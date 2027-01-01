# Dashb themes

The stock themes of [Dashb](https://github.com/4piu/dashb), a live PC dashboard for any
browser on your network. Dashb comes with them and updates them from here.

| Meridian | Segmented LED |
| --- | --- |
| ![Smooth gauges and history charts](themes/meridian/public/preview.webp) | ![Segmented LED and LCD display](themes/segments/public/preview.webp) |

To make your own theme you don't need this repository: see the
[theme guide](https://github.com/4piu/dashb/blob/main/docs/themes.md).

## Develop

```sh
bun install
bunx dashb-theme-sdk dev # made-up metrics, on port 8090
bun run dev              # in another terminal
```

Open `http://localhost:5173/themes/meridian/`. For live data, set `DASHB_SERVER` to a
running Dashb, such as `http://localhost:8080`, and skip the second command.

```sh
bun run lint
bun run pack             # type-check, build and check; writes out/<id>.zip
```

The zips can be installed in Dashb with **Themes > Install From Zip**.

## Layout

| Path | Contents |
| --- | --- |
| `themes/<id>/` | One theme. `public/` holds `theme.json`, the preview, icons and web app manifest. |
| `shared/` | Metrics hook, connection messages, formatting and long-press menu for the themes here |
| `registry.json` | What Dashb reads. Its address is built into Dashb, so never move or rename it. |

In a theme's HTML, refer to files in `public/` as `/favicon.svg` and so on; the build
makes that relative.

## Release

1. Raise `version` in the theme's `theme.json`, describe it in the theme's `CHANGELOG.md`, and
   push to `main`. The description becomes the release page, so write it for users.
2. Run the **Release themes** workflow. It publishes each new version and adds it to
   `registry.json`.
3. To give new Dashb installs this version, update `web-app/stock-themes.json` there.

Never change or delete a published version. Fixes get a new number.

## License

MIT, see [LICENSE](LICENSE). The fonts in Segmented LED have their own licenses, in
[themes/segments/public/licenses](themes/segments/public/licenses).
