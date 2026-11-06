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

## PeerTube auto follow & Global Search

If you don't want to run this application but would like to have your own index for the [PeerTube auto follow feature](https://docs.joinpeertube.org/#/admin-following-instances?id=automatically-follow-other-instances) or the [Global Search](https://framagit.org/framasoft/peertube/search-index), serve the following JSON format:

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
