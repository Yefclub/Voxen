import asyncio
from pathlib import Path

import pytest
from yt_dlp import YoutubeDL

from capture_worker import config, proc, ytdlp
from capture_worker.errors import CaptureError

URL = "https://x.com/example/status/123"
REJECTED = b"ERROR: unable to download video data: HTTP Error 416: Range Not Satisfiable"
DOWNLOAD_ERROR = b"ERROR: \r[download] Got error: HTTP Error 416: Range Not Satisfiable"


@pytest.mark.parametrize(
    ("download", "prefix", "limit"),
    [
        (ytdlp.download_audio, "media", config.MAX_DOWNLOAD_BYTES),
        (ytdlp.download_video, "video", config.MAX_FRAMES_DOWNLOAD_BYTES),
    ],
)
def test_rejected_media_range_uses_fresh_progressive_stream(
    monkeypatch, tmp_path, download, prefix, limit
):
    calls = []

    async def run(args, **kwargs):
        calls.append(args)
        out = Path(args[args.index("--paths") + 1])
        assert args[-2:] == ["--", URL]
        assert args[args.index("--proxy") + 1] == config.proxy_url()
        assert args[args.index("--downloader") + 1] == "native"
        assert args[args.index("--max-filesize") + 1] == str(limit)
        assert args[args.index("--match-filters") + 1] == f"duration <=? {config.MAX_AUDIO_SEC}"
        if len(calls) == 1:
            (out / f"{prefix}.webm").write_bytes(b"incomplete")
            return proc.Result(1, b"", REJECTED)
        assert not list(out.iterdir())
        assert "--no-continue" in args
        selector = args[args.index("--format") + 1]
        # Use the pinned selector parser without contacting any media origin.
        with YoutubeDL({"quiet": True}) as ydl:
            direct = {"format_id": "file", "protocol": "https", "acodec": "aac", "vcodec": "h264"}
            hls = {**direct, "format_id": "fragments", "protocol": "m3u8_native"}
            formats = {"formats": [direct, hls], "incomplete_formats": False}
            assert list(ydl.build_format_selector(selector)(formats)) == [direct]
        (out / f"{prefix}.mp4").write_bytes(b"complete")
        return proc.Result(0, b"", b"")

    monkeypatch.setattr(proc, "run", run)
    result = asyncio.run(download(URL, str(tmp_path)))
    assert Path(result).read_bytes() == b"complete"
    assert len(calls) == 2


@pytest.mark.parametrize(
    ("stderr", "attempts", "code"),
    [
        (REJECTED, 2, "UNSUPPORTED"),
        (DOWNLOAD_ERROR + b"\r\n", 2, "UNSUPPORTED"),
        (b"WARNING: HTTP Error 403\n" + DOWNLOAD_ERROR, 2, "UNSUPPORTED"),
        (DOWNLOAD_ERROR + b"\nERROR: unrelated failure", 1, "UNKNOWN"),
        (b"ERROR: unrelated failure\r[download] Got error: HTTP Error 416", 1, "UNKNOWN"),
        (b"WARNING: HTTP Error 416\nERROR: HTTP Error 403: Forbidden", 1, "IP_BLOCKED"),
        (b"ERROR: Tunnel connection failed: 407 Request rejected by proxy", 1, "BLOCKED_ADDRESS"),
    ],
)
def test_recovery_is_bounded_and_specific(monkeypatch, tmp_path, stderr, attempts, code):
    calls = []

    async def run(args, **kwargs):
        calls.append(args)
        return proc.Result(1, b"", stderr)

    monkeypatch.setattr(proc, "run", run)
    with pytest.raises(CaptureError) as failure:
        asyncio.run(ytdlp.download_audio(URL, str(tmp_path)))
    assert failure.value.code == code
    assert not failure.value.retryable
    assert len(calls) == attempts


@pytest.mark.parametrize("remaining", [0, 5])
def test_fresh_download_never_resets_the_budget(monkeypatch, tmp_path, remaining):
    limit = config.AUDIO_TIMEOUT_SEC
    clock = iter([0, limit - remaining])
    timeouts = []

    async def run(args, *, timeout, **kwargs):
        timeouts.append(timeout)
        return proc.Result(1, b"", REJECTED)

    monkeypatch.setattr(proc, "run", run)
    monkeypatch.setattr(ytdlp, "monotonic", lambda: next(clock))
    with pytest.raises(CaptureError) as failure:
        asyncio.run(ytdlp.download_audio(URL, str(tmp_path)))
    if remaining:
        assert timeouts == [limit, remaining]
        assert failure.value.code == "UNSUPPORTED"
    else:
        assert timeouts == [limit]
        assert failure.value.code == "TIMEOUT"
