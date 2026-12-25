# Litmiq card for Backstage

Show the [Litmiq](https://litmiq.com/) security grade of an MCP server or AI agent repository on its Backstage entity page: grade, score, findings by severity and a link to the full scorecard.

The card reads public data from the Litmiq API. There is no backend plugin, account or key.

## Install

The package is not on npm yet. Install it from the GitHub release, from your Backstage root:

```bash
yarn --cwd packages/app add backstage-plugin-litmiq@https://github.com/litmiq/backstage-plugin-litmiq/releases/download/v0.1.0/backstage-plugin-litmiq-0.1.0.tgz
```

## Add the annotation

In the component's `catalog-info.yaml`, name the public GitHub repository to grade:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: playwright-mcp
  annotations:
    litmiq.com/repo: microsoft/playwright-mcp
spec:
  type: service
  lifecycle: production
  owner: platform
```

## Show the card

**New frontend system.** In `packages/app/src/App.tsx`:

```tsx
import litmiqPlugin from 'backstage-plugin-litmiq/alpha';

const app = createApp({
  features: [litmiqPlugin /* , ...your other plugins */],
});
```

The card appears on every entity that has the annotation.

**Older frontend system.** In `packages/app/src/components/catalog/EntityPage.tsx`:

```tsx
import { EntityLitmiqCard, isLitmiqAvailable } from 'backstage-plugin-litmiq';

// Inside overviewContent:
<EntitySwitch>
  <EntitySwitch.Case if={isLitmiqAvailable}>
    <Grid item md={6} xs={12}>
      <EntityLitmiqCard />
    </Grid>
  </EntitySwitch.Case>
</EntitySwitch>
```

If your Backstage sets a strict content security policy, allow the API in `app-config.yaml`:

```yaml
backend:
  csp:
    connect-src: ["'self'", 'https://litmiq.com'] # keep your existing entries
```

## Compatibility

Built and tested against `@backstage/plugin-catalog-react` 4.1, `@backstage/frontend-plugin-api` 1.1 and React 18.

## Privacy

When someone opens an entity page with the card, their browser asks litmiq.com for the grade of the repository in the annotation. The request carries that repository name and, like any web request, the browser's IP address. No entity names, cookies or referrer are sent. Use the annotation only for public repositories. See the [privacy policy](https://litmiq.com/privacy).

Grades come from static, pattern-based review of public code. They are signals for review, not proof that a component is safe or unsafe.

## Development

```bash
npm install
npm run typecheck
npm test
npm pack
```

## License

MIT
