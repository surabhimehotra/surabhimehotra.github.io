# Academic portfolio with Sanity

The eight public portfolio pages and Sanity Studio deploy together as one Vercel project. The portfolio opens at the site root and the editing panel opens at `/studio`. Sanity stores the content. Only signed-in project members can edit or publish it.

## Configure and deploy

1. In [Sanity Manage](https://www.sanity.io/manage), create or select a project and a **public** dataset named `production`. Use this dataset for public portfolio content only.
2. Run the setup script below on Windows using Node.js 22.12 or newer. It builds both parts and imports the existing portfolio data. The import preserves edits to documents that already exist.
3. Import this GitHub repository into Vercel and set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` in the project settings. Deploy the repository root. To deploy from the setup script instead, include `-DeployVercel`.
4. In Sanity Manage, open your project’s API settings. Add the production website origin to **CORS Origins** with **Allow credentials** enabled. Use the origin alone, such as `https://example.com`, without `/studio`. Add your custom domain’s origin too if you use both URLs.
5. Open `https://your-site.example/studio` and sign in. If attaching a custom domain, add it under the Vercel project’s **Settings → Domains**.

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1 -ProjectId YOUR_PROJECT_ID
```

## Edit the portfolio

Pick a page in Studio, then pick a section to change existing text, links, or images. **Additional entries** are displayed below the existing sections. Use **Shared scholar photos** to edit photos shown on both About and Scholars.

Select **Publish** and refresh the public page after the short cache window. The site uses its bundled portfolio content if Sanity is temporarily unavailable.

## Checks

Run `npm run check` to verify the page bindings, shared photo references, and content API. With the required Sanity project settings, `npm run build` also verifies that the combined output contains working Studio asset paths.
