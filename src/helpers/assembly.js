const Mustache = require("mustache");
const fs = require("fs-extra");

const {
  getSectionContent,
  getPageContent,
  getPosts,
  getworkPosts,
  getPartials,
} = require("./content");
Mustache.escape = function (text) {
  return text;
};

async function assemblePages(filesToRender) {
  let sections = await getSectionContent();
  let posts = await getPosts();
  let workPosts = await getworkPosts();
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

module.exports = { assemblePages, savePosts, saveworkPosts };
