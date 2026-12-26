# Application behind instances.joinpeertube.org

## Dev

This project uses [pnpm](https://pnpm.io/) 12 (see the `packageManager` field in `package.json`).

```terminal
$ pnpm install --frozen-lockfile
```

Initialize the database:

```terminal
$ sudo -u postgres createuser -P peertube
$ sudo -u postgres createdb -O peertube peertube_instances
```

Then run:

```terminal
$ pnpm run dev
```

Then open http://localhost:8080.

## Production

In the root of the cloned repo:

```terminal
$ pnpm install --frozen-lockfile
$ pnpm run build
$ sudo -u postgres createuser -P peertube
$ sudo -u postgres createdb -O peertube peertube_instances
$ node dist/server.js
```

## PeerTube auto follow & Global Search without running the application

If you don't want or need to run this application in full, but still would like to have your own central index tool for PeerTube's [auto follow feature](docs.joinpeertube.org/admin/following-instances#automatically-follow-other-platforms) or the [Global Search](docs.joinpeertube.org/use/search#global-search), then host it somewhere accessible to your PeerTube server, on your web server or a static file host.

Use the format below. Replace the example hostnames with the instances you want to include, and set `total` to the number of entries in `data`.

```json
{
  "total": 5,
  "data": [
    {
      "host": "video1.example.com"
    },
    {
      "host": "video2.example.com"
    },
    {
      "host": "video3.example.com"
    },
    {
      "host": "video4.example.com"
    },
    {
      "host": "video5.example.com"
    }
  ]
}
```

Then configure PeerTube to use the URL of that JSON file as its instance list. This gives you a simple, manually maintained list without running the full `instances-peertube` application.