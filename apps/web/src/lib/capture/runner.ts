// ============================================================================
// Capture runner (spec 220) — durable capture jobs in the web process
// ============================================================================
// Same lease model as knowledge-deletion-executor: FOR UPDATE SKIP LOCKED
// claim, 90 s lease with 20 s heartbeat, fencing on workerId + status, two
// attempts. Two independent slots drain the queue (spec 234). Each step
// persists a progress event; the worker artifact is stored so a retry skips
// the download. Cancellation flips the row to CANCELLED, which breaks the
// fence; the runner notices on heartbeat or at the next step boundary.
// ============================================================================

import { randomUUID } from 'node:crypto';
import { setImmediate as nextTurn } from 'node:timers/promises';

import type { Prisma } from '../../../prisma-generated/client';
import { db } from '../db';
import { withinDeadline } from '../ai/chain';
import { SINGLE_TEXT_LIMIT } from '../source-sections';
import { scheduleResearchAfterCapture } from '../research/schedule';
import { scheduleOrganizationAfterCapture } from '../organization/schedule';
import { publishJobEvent } from '../job-events';
import { storageDeletePrefix } from '../storage';
import { artifactFromWorker, captureArtifactPrefix, loadArtifact, saveArtifact } from './artifact';
import { CaptureError, captureErrorMessage, type CaptureErrorCode } from './errors';
import { interpretStep } from './interpret-step';
import {
  CAPTURE_MAX_ATTEMPTS,
  LeaseLostError,
  claimCaptureJob,
  ensureLease,
  fence,
  mapUnknownError,
  progress,
  startHeartbeat,
  withTimeout,
  type ClaimedCaptureJob,
} from './lease';
import { billCapture, type CaptureCost, type CaptureDeps, type StepContext } from './ports';
import { publishCapturedDocument } from './publish';
import { pickMethod, uploadBlob, usableText } from './steps';
import { speechStep } from './stt-step';
import type { CaptureArtifact, CaptureWarning } from './types';
import { framesStep, visionStep } from './vision-step';
import type { AudioFormat, WorkerAudio, WorkerFileResult } from './worker-client';

export { needsSpeechToText } from './steps';
export type { AiRole, CaptureAi, CaptureDeps, UntrustedPart } from './ports';
export { CAPTURE_LEASE_TTL_MS, CAPTURE_MAX_ATTEMPTS, claimCaptureJob } from './lease';
export type { ClaimedCaptureJob } from './lease';
export { captureArtifactKey, purgeStaleCaptureArtifacts } from './artifact';
export { normalizeInterpretation } from './interpret';

const CAPTURE_TIMEOUT_MS = 60 * 60_000;
const SHORT_CAPTURE_TIMEOUT_MS = 5 * 60_000;
const EXTRACT_TIMEOUT_MS = 15 * 60_000;

// ---------------------------------------------------------------------------
// Job execution
// ---------------------------------------------------------------------------

type RunOutcome = {
  status: 'DONE' | 'COMPLETED_WITH_WARNINGS';
  transcriptId: string;
  costUsd: number | null;
  warnings: CaptureWarning[];
};

/** Classify fresh worker output before any potentially slow image or artifact writes. */
async function applySourceDeadline(
  job: ClaimedCaptureJob,
  artifact: Pick<CaptureArtifact, 'hasAudio' | 'hasVideo' | 'text' | 'segments'>,
  setDeadline: (budgetMs: number) => void,
) {
  if (
    !artifact.hasAudio &&
    !artifact.hasVideo &&
    usableText(artifact).trim().length <= SINGLE_TEXT_LIMIT
  ) {
    setDeadline(SHORT_CAPTURE_TIMEOUT_MS);
    // A crash after extraction must not grant another hour at startup.
    if (job.captureMeta.shortSource !== true) {
      job.captureMeta.shortSource = true;
      const marked = await db.job.updateMany({
        where: fence(job),
        data: { captureMeta: job.captureMeta as Prisma.InputJsonValue },
      });
      if (!marked.count) throw new LeaseLostError();
    }
  }
}

/** Extracts the source, or reuses the artifact a previous attempt stored. */
async function extractStep(
  ctx: StepContext,
  format: () => Promise<AudioFormat>,
  setDeadline: (budgetMs: number) => void,
): Promise<{ artifact: CaptureArtifact; audioFromFile: WorkerAudio | null }> {
  const { job, deps, signal } = ctx;
  await ensureLease(job, ctx.controller);
  const stored = await loadArtifact(job.userId, job.id);
  if (stored) {
    await applySourceDeadline(job, stored, setDeadline);
    // STT and vision done by an earlier attempt are reused, and still billed.
    if (stored.stt) billCapture(ctx, stored.stt.costUsd, 'artifact');
    if (stored.visionModel) billCapture(ctx, stored.visionCostUsd ?? null, 'artifact');
    return { artifact: stored, audioFromFile: null };
  }
  const upload = (
    job.type === 'CAPTURE_UPLOAD' ? (job.captureMeta.upload ?? null) : null
  ) as CaptureArtifact['upload'];
  await progress(job, 'extracting', 10);
  let result: WorkerFileResult;
  try {
    if (job.type === 'CAPTURE_UPLOAD') {
      if (!upload)
        throw new CaptureError('UNSUPPORTED', 'upload metadata missing', { retryable: false });
      result = await deps.worker.file(
        {
          body: await uploadBlob(upload),
          filename: upload.filename,
          contentType: upload.mimeType,
          // Uploads extract audio up front, so the STT format is chosen now.
          format: await format(),
        },
        withTimeout(signal, EXTRACT_TIMEOUT_MS),
      );
    } else {
      result = await deps.worker.extract(job.sourceUrl, withTimeout(signal, EXTRACT_TIMEOUT_MS));
    }
  } catch (error) {
    throw mapUnknownError(error, signal);
  }
  await applySourceDeadline(job, result, setDeadline);
  signal.throwIfAborted();
  const artifact = await artifactFromWorker(job, result, upload).catch((error) => {
    throw mapUnknownError(error, signal);
  });
  signal.throwIfAborted();
  await saveArtifact(job.userId, job.id, artifact);
  return { artifact, audioFromFile: upload ? (result.audio ?? null) : null };
}

async function prepareCapture(
  job: ClaimedCaptureJob,
  deps: CaptureDeps,
  controller: AbortController,
  cost: CaptureCost,
  setDeadline: (budgetMs: number) => void,
) {
  const ctx: StepContext = {
    job,
    deps,
    controller,
    signal: controller.signal,
    warnings: new Set(),
    cost,
  };

  // Fail before paying for downloads or STT when no text model is configured.
  const ready = deps.ai.prepareCapture
    ? await deps.ai.prepareCapture(job.userId, ctx.signal)
    : await deps.ai.isRoleConfigured(job.userId, 'standard');
  if (!ready) throw new CaptureError('AI_NOT_CONFIGURED');

  // The STT audio format is chosen once, before any audio is fetched.
  let format: AudioFormat | null = null;
  const sttFormat = async () => (format ??= await deps.ai.sttAudioFormat(job.userId));

  // 1. Extract → 2. speech → 3. keyframes → 4. vision.
  const extracted = await extractStep(ctx, sttFormat, setDeadline);
  let artifact = extracted.artifact;
  artifact = await speechStep(ctx, artifact, extracted.audioFromFile, sttFormat);
  artifact = await framesStep(ctx, artifact);
  artifact = await visionStep(ctx, artifact);

  const described =
    (artifact.imageDescriptions?.length ?? 0) + (artifact.frameDescriptions?.length ?? 0);
  if (!usableText(artifact).trim() && !artifact.description?.trim() && described === 0) {
    throw new CaptureError('NO_TEXT', 'nothing usable', { retryable: false });
  }

  // 5. Interpretation, 6. publish.
  const { interpretation, modelRef } = await interpretStep(ctx, artifact);
  await ensureLease(job, controller);
  await progress(job, 'publishing', 90);
  return { artifact, interpretation, modelRef, warnings: [...ctx.warnings] };
}

/** Once publication begins, let the fenced transaction finish atomically. */
async function publishPrepared(
  job: ClaimedCaptureJob,
  { artifact, interpretation, modelRef, warnings }: Awaited<ReturnType<typeof prepareCapture>>,
  usd: number | null,
): Promise<RunOutcome> {
  const total = usd === null ? null : Math.round(usd * 1e6) / 1e6;
  const published = await publishCapturedDocument({
    jobId: job.id,
    userId: job.userId,
    refreshTranscriptId: job.refreshTranscriptId,
    sourceUrl: job.sourceUrl,
    artifact,
    interpretation,
    method: pickMethod(artifact),
    model: modelRef,
    costUsd: total,
  });
  return {
    status: warnings.length > 0 ? 'COMPLETED_WITH_WARNINGS' : 'DONE',
    transcriptId: published.transcriptId,
    costUsd: total,
    warnings,
  };
}

export function captureBackoffMs(attempt: number): number {
  return Math.min(30_000 * 2 ** Math.max(0, attempt - 1), 10 * 60_000);
}

/** Failed-attempt cost of earlier runs of this job (spec 221: every attempt is billed). */
function carriedFailedCost(job: ClaimedCaptureJob): number {
  const value = job.captureMeta.failedCostUsd;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

async function finishFailure(
  job: ClaimedCaptureJob,
  error: CaptureError,
  now: Date,
  cost: CaptureCost,
): Promise<void> {
  const retry = error.retryable && job.attempt < CAPTURE_MAX_ATTEMPTS;
  const code: CaptureErrorCode = error.code;
  const captureMeta = {
    ...job.captureMeta,
    failedCostUsd: Math.round(cost.failedUsd * 1e8) / 1e8,
    ...(cost.failedCostUnknown && { failedCostUnknown: true }),
  } as Prisma.InputJsonValue;
  const updated = await db.job.updateMany({
    where: fence(job),
    data: retry
      ? {
          captureMeta,
          status: 'QUEUED',
          workerId: null,
          heartbeatAt: null,
          leaseExpiresAt: null,
          notBefore: new Date(now.getTime() + captureBackoffMs(job.attempt)),
          captureErrorCode: code,
          errorMsg: captureErrorMessage(code),
          progressStage: 'queued',
          progressedAt: now,
        }
      : {
          captureMeta,
          status: 'FAILED',
          workerId: null,
          heartbeatAt: null,
          leaseExpiresAt: null,
          finishedAt: now,
          captureErrorCode: code,
          errorMsg: captureErrorMessage(code),
          progressStage: 'failed',
          progressedAt: now,
        },
  });
  if (updated.count === 1) {
    await publishJobEvent(job.userId, {
      jobId: job.id,
      stage: retry ? 'queued' : 'failed',
      errorMsg: captureErrorMessage(code),
    }).catch(() => {});
  }
}

/** Runs one claimed job to a terminal or requeued state. Never throws. */
export async function runCaptureJob(job: ClaimedCaptureJob, deps: CaptureDeps): Promise<void> {
  const controller = new AbortController();
  const stopHeartbeat = startHeartbeat(job, controller);
  const now = deps.now ?? (() => new Date());
  const carried = carriedFailedCost(job);
  const failedCostUnknown = job.captureMeta.failedCostUnknown === true;
  const cost: CaptureCost = {
    usd: failedCostUnknown ? null : carried,
    failedUsd: carried,
    failedCostUnknown,
  };
  const expired = new DOMException('Capture processing deadline', 'TimeoutError');
  let timer: ReturnType<typeof setTimeout> | undefined;
  function setDeadline(budgetMs: number) {
    controller.signal.throwIfAborted();
    clearTimeout(timer);
    const remaining = job.firstClaimAt.getTime() + budgetMs - now().getTime();
    if (remaining <= 0) throw expired;
    timer = setTimeout(() => controller.abort(expired), Math.min(remaining, budgetMs));
    timer.unref?.();
  }
  try {
    setDeadline(
      job.captureMeta.shortSource === true ? SHORT_CAPTURE_TIMEOUT_MS : CAPTURE_TIMEOUT_MS,
    );
    const prepared = await withinDeadline(controller.signal, () =>
      prepareCapture(job, deps, controller, cost, setDeadline),
    );
    clearTimeout(timer);
    controller.signal.throwIfAborted();
    const outcome = await publishPrepared(job, prepared, cost.usd);
    const finishedAt = now();
    const updated = await db.job.updateMany({
      where: fence(job),
      data: {
        status: outcome.status,
        workerId: null,
        heartbeatAt: null,
        leaseExpiresAt: null,
        finishedAt,
        captureCostUsd: outcome.costUsd,
        captureMeta: { ...job.captureMeta, warnings: outcome.warnings } as Prisma.InputJsonValue,
        progressStage: outcome.status === 'DONE' ? 'done' : 'completed_with_warnings',
        progressPercent: 100,
        progressedAt: finishedAt,
      },
    });
    if (updated.count === 1) {
      await scheduleResearchAfterCapture(job.userId, outcome.transcriptId);
      await scheduleOrganizationAfterCapture(job.userId, outcome.transcriptId);
      await publishJobEvent(job.userId, {
        jobId: job.id,
        stage: outcome.status === 'DONE' ? 'done' : 'completed_with_warnings',
        percent: 100,
        transcriptId: outcome.transcriptId,
      }).catch(() => {});
      // The published document owns its text and thumbnail now; the capture
      // artifact (full captured text and images) must not outlive it.
      await storageDeletePrefix(captureArtifactPrefix(job.userId, job.id)).catch(() => {});
    }
  } catch (error) {
    if (error instanceof LeaseLostError || controller.signal.reason instanceof LeaseLostError)
      return;
    const deadlineElapsed = error === expired || controller.signal.reason === expired;
    // Aborting the chain releases our wait before its nested promise handlers
    // can bill earlier attempts. Drain those handlers without awaiting a stuck provider.
    if (controller.signal.reason === expired) await nextTurn();
    const mapped = deadlineElapsed
      ? new CaptureError('TIMEOUT', 'Capture processing deadline', { retryable: false })
      : error instanceof CaptureError
        ? error
        : new CaptureError('UNKNOWN', error instanceof Error ? error.name : 'unknown');
    if (mapped.code === 'UNKNOWN') {
      console.error('[capture] unexpected failure', {
        jobId: job.id,
        error: error instanceof Error ? error.message.slice(0, 300) : 'unknown',
      });
    }
    await finishFailure(job, mapped, now(), cost).catch(() => {});
  } finally {
    clearTimeout(timer);
    stopHeartbeat();
  }
}

// ---------------------------------------------------------------------------
// Drain loop
// ---------------------------------------------------------------------------

type CaptureSlot = { task: Promise<void> | null; wakeup: boolean };
const slots: CaptureSlot[] = Array.from({ length: 2 }, () => ({ task: null, wakeup: false }));

export async function listRunnableCaptureJobs(now = new Date(), limit = 10): Promise<string[]> {
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM "Job"
    WHERE type IN ('CAPTURE_LINK', 'CAPTURE_UPLOAD')
      AND (
        (status = 'QUEUED' AND ("notBefore" IS NULL OR "notBefore" <= ${now}))
        OR (status = 'RUNNING' AND "leaseExpiresAt" < ${now})
      )
    ORDER BY "queuedAt" ASC, id ASC
    LIMIT ${limit}
  `;
  return rows.map((row) => row.id);
}

async function drainSlot(slot: CaptureSlot, deps: CaptureDeps): Promise<void> {
  try {
    for (let guard = 0; guard < 1_000; guard += 1) {
      slot.wakeup = false;
      const ids = await listRunnableCaptureJobs();
      let job: ClaimedCaptureJob | null = null;
      for (const id of ids) {
        // A reclaimed lease must never share a fence with the old attempt.
        job = await claimCaptureJob(id, `web-capture-${randomUUID()}`);
        if (job) break;
      }
      if (job) await runCaptureJob(job, deps);
      // A notification may have arrived after the last empty query started.
      else if (!slot.wakeup) return;
    }
  } finally {
    slot.task = null;
  }
}

/** Wake idle slots immediately, even when another capture is still running. */
export async function drainCaptureJobs(deps: CaptureDeps): Promise<void> {
  await Promise.all(
    slots.map((slot) => {
      slot.wakeup = true;
      slot.task ??= drainSlot(slot, deps);
      return slot.task;
    }),
  );
}
