# n8n-nodes-shotmint

An [n8n](https://n8n.io) community node for [Shotmint](https://shotmint.creasework.com), a pay-as-you-go screenshot, PDF and page-content API.

- **Screenshot**: PNG, JPEG or WebP of a URL or of your own HTML (full page, one element, phone emulation, dark mode, ad and chat-widget blocking, retina, thumbnails).
- **PDF**: print a URL, up to 20 URLs merged into one file, or your HTML (A3 to Tabloid, margins, page numbers, header and footer templates, watermark, bookmarks, tagged PDF, document title and author).
- **Page Content**: the main text of a page (or of a PDF link) as Markdown, plain text or clean HTML, with title, author and date. Useful before an AI step.
- **Site Check** (free, no credit used): up or down, SSL certificate expiry, redirect chain, security-header grade, broken links on a page, technologies used, DNS and email records (SPF, DMARC, DKIM), llms.txt.
- **Account**: credits left on the key and its top-up link.

The node can be used as a tool by n8n's AI Agent.

## Installation

In n8n: **Settings > Community Nodes > Install**, then enter `n8n-nodes-shotmint`. See the [n8n guide to community nodes](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Get a key at [shotmint.creasework.com](https://shotmint.creasework.com): free, no signup or card, with a free allowance refilled on the 1st of every month (UTC). The current allowance is on the [pricing page](https://shotmint.creasework.com/pricing).
2. In n8n, create a **Shotmint API** credential and paste the key. The credential test reads your balance.

## Pricing (EUR — Save 2 Months on Annual)

One credit per successful render; failed renders and site checks cost nothing.

- **Free:** €0 — 15 renders/mo, no signup (`POST https://shotmint.creasework.com/v1/keys/free`)
- **Starter:** **€12/mo** *(reg. €15/mo, `€150/yr`)* — 3,000 credits/mo · 3 schedules · 10 monitors
- **Pro *(Most Popular)*:** **€31.20/mo** *(reg. €39/mo, `€390/yr`)* — 15,000 credits/mo · 30 schedules · **ProofVault RFC 3161 (12-mo)** · 50 monitors
- **Agency:** **€103.20/mo** *(reg. €129/mo, `€1,290/yr`)* — 75,000 credits/mo · 200 schedules · **ProofVault RFC 3161 (36-mo)** · 200 monitors
- *One-off jobs from €3 · Prepaid packs also available: €9 / 1,500 · €29 / 6,000 · €79 / 20,000 (never expire).*

**Plans (`FOUNDING20` -20% × 3 mo auto-applied):** [Starter €12/mo](https://shotmint.creasework.com/pricing?ref=n8n) · [**Pro €31.20/mo**](https://shotmint.creasework.com/pricing?ref=n8n) · [Agency €103.20/mo](https://shotmint.creasework.com/pricing?ref=n8n) · [Manage plans & Billing Portal](https://shotmint.creasework.com/pricing?ref=n8n)

## Popular Recurring Automation Workflows

- **Weekly Compliance Archive (RFC 3161):** Schedule Trigger → HTTP Request `POST /v1/schedules` (`mode: "evidence_rfc3161"`) → store verified `/verify/:id` proof link in Drive/Notion/Slack. ([ProofVault details](https://shotmint.creasework.com/compliance-archive))
- **Website Visual Diff Monitor:** Schedule Trigger → Shotmint Visual Diff → notify Slack/Email when layout changes exceed threshold. ([Snapshot Watch details](https://shotmint.creasework.com/snapshot-watch))
- **Automated Client Report PDF:** Cron/Webhook → Shotmint HTML/Handlebars Template-to-PDF + Brand Audit → email attachment.

## Outputs

- Screenshot and PDF: the file in the binary field you name (default `data`), plus `credits_remaining`, `page_status` (the HTTP status the target page answered with: 403 often means a bot wall, 404 an error page) and `file_name`.
- Page Content, Site Check, Account: JSON, as described in the [API docs](https://shotmint.creasework.com/docs).

## Compatibility

Built with `@n8n/node-cli` 1.4 and tested on n8n 2.50. No runtime dependencies.

## Resources

- [API docs](https://shotmint.creasework.com/docs) · [OpenAPI](https://shotmint.creasework.com/openapi.json) · [MCP server](https://shotmint.creasework.com/mcp-server)
- Support: hello@creasework.com

## License

[MIT](LICENSE.md)


## Remote MCP Server (51 Tools, AI Agents & OAuth 2.1)

In n8n, add an **MCP Client Tool** node to your AI Agent (official registry ID `com.creasework.shotmint/shotmint`):

- **Endpoint (Streamable HTTP):** `https://shotmint.creasework.com/mcp`
- **Endpoint (Legacy SSE):** `https://shotmint.creasework.com/sse`
- **Auth:** **OAuth 2.1** (RFC 9728 / RFC 8414 / RFC 7591 DCR + PKCE S256) or Bearer token (`Authorization: Bearer YOUR_SHOTMINT_KEY`)
- **Server Card:** `https://shotmint.creasework.com/.well-known/mcp/server-card.json`
- **Tools include:** Screenshots, HTML/URL to PDF, **Reusable Handlebars PDF Templates** (`pdf-templates`), **Chart.js Image API** (`render_chart`, `get_chart_url`), **Dynamic Image Templates** (`render_image_template`, `get_image_template_url`), Clean Markdown Extraction, and free Site Checks (uptime, SSL, DNS, headers, links, redirects, tech, llms.txt).
- **Free key (no signup or card):** `curl -X POST https://shotmint.creasework.com/v1/keys/free` (or call the `get_free_key` MCP tool directly).

```json
{
  "mcpServers": {
    "shotmint": {
      "url": "https://shotmint.creasework.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SHOTMINT_KEY"
      }
    }
  }
}
```
