# ServiceNow YouTube newsletter

Turn a selected channel’s video metadata into a reading list and draft knowledge articles. Use the browser interface for editorial review or the command line for local curation. The tool does not publish to ServiceNow.

## Quick start

Use Node 22 or newer. Run from the repository root.

```sh
npm ci
node test.mjs
cp .env.example .env
```

Set YOUTUBE_API_KEY to a private YouTube Data API key with appropriate restrictions. Set CHANNEL_ID to the target channel ID. Start `npm run web` and open http://127.0.0.1:3000 or use `npm start` for interactive curation. Requests consume provider quota. Keep the interface local.

## Data flow

[YouTube service](src/services/youtubeService.js) retrieves metadata. [Content filter](src/services/contentFilter.js) matches categories and keywords even when tags are missing. [Generators](src/generators) render newsletter and knowledge drafts. Review links and source attribution before sharing. Captions may be unavailable. A metadata summary cannot establish what the speaker actually said.

The offline test checks case-insensitive filtering and verifies that saving configuration excludes credential values. Local settings, output and dependency folders are ignored by Git. Live channel fetching was not exercised during packaging.
