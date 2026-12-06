---
tipo: fix
titulo_en: Voxen 0.16.1 — reliable startup during MCP OAuth registration
titulo_pt_br: Voxen 0.16.1 — inicialização confiável durante o registro OAuth do MCP
---

Voxen can finish starting when the OAuth provider and the legacy grant upgrade
register the same MCP resource at the same time. Startup preserves an
existing resource's configuration and completes the upgrade of legacy grants.

This patch adds no database migrations. For an upgrade directly from
`0.15.x`, follow the backup and chat archive steps in the
[v0.16.0 upgrade notes](https://github.com/Yefclub/Voxen/blob/v0.16.0/changelog/RELEASE.md#self-hosted-upgrades-from-015x).

<!-- pt-BR -->

A Voxen conclui a inicialização quando o provedor OAuth e a atualização
de autorizações legadas registram o mesmo recurso MCP ao mesmo tempo.
A inicialização preserva as configurações do recurso existente e conclui a
atualização das autorizações legadas.

Este patch não inclui novas migrations. Para atualizar diretamente da
`0.15.x`, siga as etapas de backup e exportação do histórico de chat nas
[notas de atualização da v0.16.0](https://github.com/Yefclub/Voxen/blob/v0.16.0/changelog/RELEASE.md#atualização-de-instalações-self-hosted-da-versão-015x).
