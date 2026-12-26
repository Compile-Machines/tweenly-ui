# tweenly-ui

Part of [Tweenly](https://github.com/Compile-Machines/tweenly-aiws). The website: React 19, TypeScript, Vite and Tailwind.

| Address | What |
| --- | --- |
| `/docs` | Landing page |
| `/interpolate` | The app |
| `/developers` | How to use the API |
| `/admin` | For the owner of the site |

## Run it

Start the rest of Tweenly first ([how](https://github.com/Compile-Machines/tweenly-aiws#run-everything)). Then:

```sh
npm ci
npm run dev
```

It opens on http://localhost:5173 and sends `/api` and `/v1` to the BFF on port 5000. For another address, set `API_PROXY_TARGET`.

`npm run build` checks the types and makes the files that `nginx.conf` serves.

## Licence

[AGPL-3.0](LICENSE). Copyright 2026 Jiano Freo. You may use, change and host it, also commercially. If you change it and let other people use it over a network, you must offer them your source code.
