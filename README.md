# MarketMind AI Release Sprint

I built this zero-dependency GitHub Action to turn every published release into a governed 7-day LinkedIn, Bluesky, and Telegram sprint — built for **release notes linkedin**, **changelog bluesky**, and **github release automation** workflows.

Nothing auto-publishes without sign-off unless you explicitly enable `auto_schedule`.

## Quickstart

```yaml
name: Release to Distribution
on:
  release:
    types: [published]

jobs:
  sprint:
    runs-on: ubuntu-latest
    steps:
      - uses: ritishpavankumar/marketmind-release-sprint@v1
        with:
          marketmind_api_key: ${{ secrets.MARKETMIND_API_KEY }}
          release_tag: ${{ github.event.release.tag_name }}
          release_notes: ${{ github.event.release.body }}
          auto_schedule: 'false'
```

## Inputs

| Input | Required | Default | Description |
|---|---|---|---|
| `marketmind_api_key` | Yes | — | Your `mm_live_...` API key from Brand Brain → Stage 5 Developer API |
| `api_base_url` | No | `https://marketmindhq.pages.dev` | MarketMind AI API base URL |
| `brand_url` | No | `''` | Optional website URL to refresh brand context first |
| `release_tag` | No | `GITHUB_REF_NAME` | Release tag or version label |
| `release_notes` | No | `''` | Release notes / changelog summary |
| `auto_schedule` | No | `'false'` | Schedule the first generated deliverable 1 hour ahead |

## License

MIT
