const Mustache = require("mustache");
const fs = require("fs-extra");
const dayjs = require("dayjs");

const {
  getSectionContent,
  getPageContent,
  getPosts,
  getworkPosts,
  getLinks,
  getPartials,
} = require("./content");
Mustache.escape = function (text) {
  return text;
};

// merges posts, work posts, and links into one list sorted newest-first
// each item gets a `data.type` to label where it came from, and a
// `data.feedDate` holding the date text to show for it
function buildFeed(posts, workPosts, links) {
  let tag = (items, type) =>
    items.map((item) => ({
      ...item,
      data: {
        ...item.data,
        type: item.data.type || type,
        feedDate: item.data.timeline || item.data.formattedDate,
      },
    }));

  return [
    ...tag(posts, "Blog"),
    ...tag(workPosts, "Work"),
    ...tag(links, "Link"),
  ].sort((a, b) => dayjs(b.data.date).valueOf() - dayjs(a.data.date).valueOf());
}

async function assemblePages(filesToRender) {
  let sections = await getSectionContent();
  let posts = await getPosts();
  let workPosts = await getworkPosts();
  let links = await getLinks();
  let partials = await getPartials();

  let pagesArray = [];

  // Renders output of each page in the pages array, also stores the
  // filename to be used, and the stylesheet used
  for (let file of filesToRender) {
    let view;
    let page = await getPageContent(file);

    // Initialize base view object

    view = {
      title: page.options.title,
      content: page.content,
      style: `../assets/css/${page.options.style}.css`,
    };

    // Add blog posts if blog option is true
    if (page.options.blog) {
      let maxPosts = page.options.maxPosts;
      view.posts = maxPosts ? Array.from(posts).splice(0, maxPosts) : posts;
    }

    // Add work items if work option is true
    if (page.options.work) {
      let maxWorkPosts = page.options.maxWorkPosts || page.options.maxPosts;
      view.workItems = maxWorkPosts
        ? Array.from(workPosts).splice(0, maxWorkPosts)
        : workPosts;
    }

    // Add links if links option is true
    if (page.options.links) {
      let maxLinks = page.options.maxLinks;
      view.links = maxLinks ? Array.from(links).splice(0, maxLinks) : links;
    }

    // Add the combined feed if feed option is true
    if (page.options.feed) {
      let maxFeedItems = page.options.maxFeedItems;
      let feed = buildFeed(posts, workPosts, links);
      view.feed = maxFeedItems ? feed.splice(0, maxFeedItems) : feed;
    }

    let template = await fs.readFileSync(page.options.template, "utf8");

    let baseName = file.split("/").pop().replace(/\.md$/, "");

    // pages with `folder: true` in their front matter are saved as
    // <name>/index.html so they get a clean /<name> url
    let filePath = page.options.folder
      ? `./_site/${baseName}/index.html`
      : `./_site/${baseName}.html`;

    // passing in views, sections, and partials to be allowed use on blog.html or index.html
    let output = Mustache.render(template, { ...view, sections }, partials);

    pagesArray.push({
      output,
      filePath,
      stylesheet: `./assets/css/${page.options.style}.css`,
    });
  }
  return pagesArray;
}

async function savePosts() {
  let posts = await getPosts();
  // skip entirely when a site has no blog posts, so templates/post.html is not required
  if (!posts.length) return;

  let template = await fs.readFileSync("./templates/post.html", "utf8");
  let partials = await getPartials();

  for (post of posts) {
    let output = Mustache.render(
      template,
      { content: post.fullContent, data: post.data },
      partials,
    );
    await fs.outputFile(post.data.fileName, output, { flag: "w+" });
    console.log(`Blog post saved to ${post.data.fileName}`);
  }
}

async function saveworkPosts() {
  let workPosts = await getworkPosts();
  // skip entirely when a site has no work posts, so templates/work-post.html is not required
  if (!workPosts.length) return;

  let template = await fs.readFileSync("./templates/work-post.html", "utf8");
  let partials = await getPartials();

  for (post of workPosts) {
    let output = Mustache.render(
      template,
      { content: post.fullContent, data: post.data },
      partials,
    );
    await fs.outputFile(post.data.fileName, output, { flag: "w+" });
    console.log(`work post saved to ${post.data.fileName}`);
  }
}

async function saveLinks() {
  // link pages are optional - links only get a page of their own when the
  // site has a templates/link.html
  if (!fs.existsSync("./templates/link.html")) return;

  let links = await getLinks();
  if (!links.length) return;

  let template = await fs.readFileSync("./templates/link.html", "utf8");
  let partials = await getPartials();

  for (link of links) {
    let output = Mustache.render(
      template,
      { content: link.fullContent, data: link.data },
      partials,
    );
    await fs.outputFile(link.data.fileName, output, { flag: "w+" });
    console.log(`link saved to ${link.data.fileName}`);
  }
}

module.exports = { assemblePages, savePosts, saveworkPosts, saveLinks };
