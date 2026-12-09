# InGen
A very basic and minimal static site generator built with NodeJS. The templating engine used is [Mustache](https://www.npmjs.com/package/mustache), as well as [Markdown-it](https://www.npmjs.com/package/markdown-it) for markdown to html conversion (with syntax highlighting via [highlight.js](https://www.npmjs.com/package/highlight.js)).

For development, the built site uses [Express](https://www.npmjs.com/package/express) to serve the site to the user at `localhost:3000` for design/testing purposes. The files are watched for changes and the site is rebuilt using [Nodemon](https://www.npmjs.com/package/nodemon).

_ATTN: This project is a work in progress as an exercise for myself to get more familiar with NodeJs and working with the file system._

## How to use

There are two ways to use InGen:

**1. As a starter** — clone this repo, run `npm install`, and edit the `content/` and `templates/` directories directly.

**2. As a dependency of your own site repo** — your repo owns `content/` and `templates/`, and InGen is installed as the build tool:

```
npm install github:jordanvidrine/InGen
```

```json
{
  "scripts": {
    "build": "ingen build",
    "start": "ingen serve",
    "watch": "ingen watch"
  }
}
```

To pull in a newer version of InGen later, run `npm update ingen`.

## Commands

All commands run against the current working directory — they expect a `content/` and `templates/` folder in the directory you run them from.

| Command | What it does |
|---|---|
| `ingen build` | Builds the site from `content/` into `_site/` |
| `ingen serve` | Serves `_site/` at `localhost:3000` (set `PORT` to override) |
| `ingen watch` | Rebuilds whenever files in `content/` or `templates/` change |

(In this repo, the same commands are available as `npm run build`, `npm run serve`, and `npm run watch`.)

## Pages

Create `.md` files in the root of the `content` directory. For the site to work properly it needs one `index.md`. Other `.md` files can be created as well.

In each markdown file use the following structure for the 'head' of the document, also called front matter. Below the front matter, feel free to create any markdown specific content you wish. Front Matter MUST exist for build to work properly.
```markdown
---
title: My First Ingen Page
style: splendor
template: base
---

# My First InGen Page
Welcome to my first page created with Jordan Vidrine's InGen static site generator!
```

The style and template MUST correspond to an actual named style sheet from the `content/assets/css` folder and an actual named `.html` file in the `templates` directory. In this case `content/assets/css/splendor.css` and `templates/base.html`.

Markdown content is rendered with Mustache templating. Please read the [Mustache docs](https://mustache.github.io/) to familiarize yourself with the correct syntax.

### Page front matter options

| Option | What it does |
|---|---|
| `title` | Page title, available as `{{title}}` in templates |
| `style` | Stylesheet name from `content/assets/css` (default: `splendor`) |
| `template` | Template name from `templates/` (default: `base`) |
| `folder` | `folder: true` saves the page as `<name>/index.html` instead of `<name>.html`, giving it a clean `/<name>` url |
| `blog` | `blog: true` exposes the blog posts collection to the template as `{{#posts}}` |
| `maxPosts` | Limits how many posts a `blog: true` page receives |
| `work` | `work: true` exposes the work posts collection as `{{#workItems}}` |
| `maxWorkPosts` | Limits how many work posts a `work: true` page receives (falls back to `maxPosts`) |
| `<collection>` | For a [custom collection](#custom-collections): `discovery: true` exposes `content/discovery/` as `{{#discovery}}` |
| `max<Collection>` | Limits how many items that page receives, e.g. `maxDiscovery: 3` |
| `feed` | `feed: true` exposes posts, work posts, and custom collections merged into one newest-first list as `{{#feed}}` |
| `maxFeedItems` | Limits how many items a `feed: true` page receives |

## Collections (all optional)

These directories are all optional — if one doesn't exist, the build simply skips it.

- **`content/posts/`** — blog posts, named like `8-1-2019-My-Post-Title.md`. Each post is rendered with `templates/post.html` and saved to `_site/blog/<year>/<month>/<Title>.html`. Posts are listed newest-first on any `blog: true` page. Post data available in templates includes `{{data.title}}`, `{{data.href}}`, `{{data.formattedDate}}`, `{{data.isoDate}}`, `{{data.description}}` (auto-generated from an excerpt if not provided), and `{{data.cover}}`. Put `<--read more-->` in a post to mark where its excerpt ends.
- **`content/work-posts/`** — portfolio/work entries. Each is rendered with `templates/work-post.html` and saved to `_site/work/<Title>.html`.
- **any other folder in `content/`** — a [custom collection](#custom-collections) named after the folder.
- **`content/sections/`** — reusable chunks of markdown, available to any page template as `{{sections.<filename>}}`.
- **`templates/partials/`** — Mustache partials, usable in any template as `{{> partialName}}`.
- **`content/assets/`** — copied as-is to `_site/assets/`.

### Custom collections

Any folder in `content/` that InGen doesn't already use becomes a collection named after the folder — no configuration needed. The names `assets`, `posts`, `work-posts`, `sections`, `blog`, `work`, `feed`, `title`, `content`, `style`, `template`, and `folder` are taken and are never treated as custom collections.

For a folder called `content/discovery/`:

- **Entries** are `.md` files, listed newest filename first, so name them with a sortable date prefix like `2026-06-05-Starmaker.md`. Front matter takes `title` and `date`, plus anything else you want in `{{data.*}}` (`href`, `cover`, `cover-alt`, …). The body is available as `{{content}}`; put `<--read more-->` in it to mark where the excerpt ends.
- **Listing** — a page with `discovery: true` receives the entries as `{{#discovery}}`. `maxDiscovery` limits how many.
- **Pages** — by default entries are only listed. If the site has a `templates/discovery.html`, each entry is also rendered with it and saved to `_site/discovery/<Title>.html`. `{{data.href}}` then points to that page and `{{data.link}}` holds the `href` from the entry's front matter. That template is for entries only, so give the page that lists them a template with a different name.
- **Feed** — entries are included in the combined feed, labelled `Discovery`.

A hyphenated folder is camelCased for its option and section: `content/side-projects/` is listed with `side-projects: true` as `{{#sideProjects}}`, limited with `maxSideProjects`, uses `templates/side-projects.html`, and is labelled `Side Projects` in the feed.

### The combined feed

A `feed: true` page receives `{{#feed}}` — blog posts, work posts, and every custom collection merged and sorted by their `date`, newest first. Each item has the same `{{content}}` and `{{data.*}}` it has in its own collection, plus `{{data.type}}` (`Blog`, `Work`, or the collection's label — an entry can override it with its own `type`) and `{{data.feedDate}}` (a work post's `timeline` if it has one, otherwise `formattedDate`).

Code blocks in markdown are automatically syntax-highlighted with highlight.js (add a highlight.js theme stylesheet to your css to style them).

#### TODOS
- **Implement pagination on blog/index.html**
- (DONE!) Ship InGen as an installable CLI (`ingen build|serve|watch`) so site repos can depend on it instead of copying it
- (DONE!) Implement build to save MD post files to their respective location inside of site
  - example: /site/posts/8/8-1-19-Blog-Post-Title.html
- (DONE!) Implement dev server to dynamically watch file edits
- (DONE!) Copy assets folder from content to site
- (DONE!) Implement ability to add posts from a post directory to the site
- (DONE!) Separate getting page data from getting sections as they are independent of one another
- (DONE!) Creation of multiple .html files at once
