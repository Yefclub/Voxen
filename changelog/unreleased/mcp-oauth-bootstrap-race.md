---
tipo: fix
titulo_en: Reliable startup when registering MCP OAuth
titulo_pt_br: Inicialização confiável ao registrar o OAuth do MCP
---

Voxen can finish starting if the OAuth provider and the legacy grant upgrade
register the MCP resource at the same time. Existing resource settings and
grants are preserved.

<!-- pt-BR -->

A Voxen conclui a inicialização quando o provedor OAuth e a atualização de
autorizações legadas tentam registrar o recurso MCP ao mesmo tempo. As
configurações do recurso e as autorizações existentes são preservadas.
