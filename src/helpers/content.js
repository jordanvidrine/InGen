const MarkdownIt = require("markdown-it");
const hljs = require("markdown-it-highlightjs");
const fs = require("fs-extra");
const dayjs = require("dayjs");

const md = MarkdownIt({ html: true }).use(hljs, {
  hljs: require("highlight.js"),
});

// Function to safely truncate HTML content at a specific marker
function createSafeExcerpt(htmlContent, marker = "&lt;--read more--&gt;") {
  const markerIndex = htmlContent.indexOf(marker);
  if (markerIndex === -1) {
    return htmlContent; // No marker found, return full content
  }

  let excerpt = htmlContent.substring(0, markerIndex);

  // First, explicitly remove heading tags and their content to ensure no headings in excerpts
  excerpt = excerpt.replace(/<h[1-6][^>]*>.*?<\/h[1-6]>/gi, "");

  // Then strip all remaining HTML tags from excerpt to avoid broken HTML
  // This ensures excerpts are clean text without formatting issues
  excerpt = excerpt.replace(/<[^>]*>/g, "");

  // Clean up any remaining HTML entities and extra whitespace
  excerpt = excerpt
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

  // Only return content if there's meaningful text after processing
  if (!excerpt || excerpt.length === 0) {
    return ""; // Return empty string if no meaningful content
  }

  // Wrap in paragraph tag for consistent styling
  return `<p>${excerpt}</p>`;
}

// returns an object containing section titles as keys, and their corresponding
// rendered markdown to html text
async function getSectionContent() {
  let sectionContent = {};

  // sections are optional - a site without a content/sections directory still builds
  if (!fs.existsSync("./content/sections")) return sectionContent;

  try {
    let sections = await fs.readdirSync("./content/sections");

    // renders markdown into html files and stores them to sectionContent object
    for (let section of sections) {
      // only render files ending in .md
      if (/(.md)$/.test(section)) {
        let rawContent = await fs.readFileSync(
          `./content/sections/${section}`,
          "utf8",
        );
        let renderedContent = md.render(rawContent);
        let html = "<section>" + renderedContent + "</section>";
        sectionContent[`${section.split(".")[0]}`] = html;
      }
    }

    return sectionContent;
  } catch (e) {
    console.log(e);
    return {};
  }
}

async function getPartials() {
  let partialsData = {};

  // partials are optional - a site without a templates/partials directory still builds
  if (!fs.existsSync("./templates/partials")) return partialsData;

  let partials = await fs.readdirSync("./templates/partials");

  for (let template of partials) {
    let path = "./templates/partials/" + template;
    let partialName = template.split(".")[0];
    let partialContent = await fs.readFileSync(path, "utf8");
    partialsData[partialName] = partialContent;
  }

  return partialsData;
}

async function getPosts() {
  let postsContent = [];

  // blog posts are optional - a site without a content/posts directory still builds
  if (!fs.existsSync("./content/posts")) return postsContent;

  try {
    let posts = await fs.readdirSync("./content/posts").reverse();

    // renders markdown into html and stores it to the postsContent object
    // will also need to save to individual html files for pages that show singular
    // posts
    for (let post of posts) {
      let postContent = await fs.readFileSync(
        `./content/posts/${post}`,
        "utf8",
      );

      // parse options and store to an object
      let dataArray = postContent
        .split("\n")
        .map((line) => line.replace("\r", ""));
      let postData = {};

      // Find only the first two occurrences of "---" for front matter
      let firstDelimiter = dataArray.indexOf("---");
      let secondDelimiter = dataArray.indexOf("---", firstDelimiter + 1);

      if (firstDelimiter !== -1 && secondDelimiter !== -1) {
        dataArray
          .splice(firstDelimiter + 1, secondDelimiter - firstDelimiter - 1)
          .forEach((data) => {
            if (data.includes(":")) {
              let key = data.split(":")[0];
              // Convert hyphenated keys to camelCase for template access
              let camelKey = key.replace(/-([a-z])/g, (g) =>
                g[1].toUpperCase(),
              );
              let value = data.split(":")[1].trim();
              // Remove surrounding quotes if present
              value = value.replace(/^["']|["']$/g, "");
              postData[camelKey] = value;
            }
          });
      }
      // removing front matter from content - only remove the first front matter block
      let frontMatterRegex = /^---\r?\n[\s\S]*?\n---\r?\n/;
      postContent = postContent.replace(frontMatterRegex, "");
      // render to html
      postContent = md.render(postContent);

      let year = postData.date.split("-")[postData.date.split("-").length - 1];
      let month = postData.date.split("-")[0];
      // Create URL-safe version of title by removing/replacing special characters
      let title = postData.title
        .replace(/[^\w\s-]/g, "") // Remove all special characters except word chars, spaces, hyphens
        .replace(/\s+/g, "-") // Replace spaces with hyphens
        .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
        .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens

      function formatDate(date) {
        if (dayjs(date).year() < dayjs().year()) {
          return dayjs(date).format("MMMM D, YYYY");
        } else {
          return dayjs(date).format("MMM D");
        }
      }

      let formattedDate = formatDate(postData.date);
      let isoDate = dayjs(postData.date).format("YYYY-MM-DDTHH:mm:ss[Z]");

      let fileName = `./_site/blog/${year}/${month}/${title}.html`;
      let href = `/blog/${year}/${month}/${title}.html`;

      // If no description provided, create one from content excerpt
      if (!postData.description) {
        // Create safe excerpt that handles HTML properly for description fallback
        let tempExcerpt = createSafeExcerpt(postContent);
        // Remove HTML tags and truncate for meta description
        postData.description = tempExcerpt
          .replace(/<[^>]*>/g, "")
          .substring(0, 160);
      }

      // Normalize cover path for absolute URLs (remove relative path indicators)
      if (postData.cover) {
        postData.cover = postData.cover.replace(/^(\.\.\/)+/, "/");
      }

      postData = { ...postData, fileName, href, formattedDate, isoDate };

      // create safe excerpt that handles HTML properly
      shortenedContent = createSafeExcerpt(postContent);

      postsContent.push({
        content: shortenedContent,
        fullContent: postContent.replace(
          /(\n?\r?)(&lt;--read more--&gt;\n?\r?)(\n?\r?)*/g,
          "",
        ),
        data: postData,
      });
    }
  } catch (e) {
    console.log(e);
  }
  return postsContent;
}

async function getworkPosts() {
  let workContent = [];

  // work posts are optional - a site without a content/work-posts directory still builds
  if (!fs.existsSync("./content/work-posts")) return workContent;

  try {
    let workPosts = await fs.readdirSync("./content/work-posts").reverse();

    // renders markdown into html and stores it to the workContent object
    // will also need to save to individual html files for pages that show singular
    // work posts
    for (let post of workPosts) {
      let postContent = await fs.readFileSync(
        `./content/work-posts/${post}`,
        "utf8",
      );

      // parse options and store to an object
      let dataArray = postContent
        .split("\n")
        .map((line) => line.replace("\r", ""));
      let postData = {};

      // Find only the first two occurrences of "---" for front matter
      let firstDelimiter = dataArray.indexOf("---");
      let secondDelimiter = dataArray.indexOf("---", firstDelimiter + 1);

      if (firstDelimiter !== -1 && secondDelimiter !== -1) {
        dataArray
          .splice(firstDelimiter + 1, secondDelimiter - firstDelimiter - 1)
          .forEach((data) => {
            if (data.includes(":")) {
              let key = data.split(":")[0];
              // Convert hyphenated keys to camelCase for template access
              let camelKey = key.replace(/-([a-z])/g, (g) =>
                g[1].toUpperCase(),
              );
              let value = data.split(":")[1].trim();
              // Remove surrounding quotes if present
              value = value.replace(/^["']|["']$/g, "");
              postData[camelKey] = value;
            }
          });
      }
      // removing front matter from content - only remove the first front matter block
      let frontMatterRegex = /^---\r?\n[\s\S]*?\n---\r?\n/;
      postContent = postContent.replace(frontMatterRegex, "");
      // render to html
      postContent = md.render(postContent);

      // Create URL-safe version of title by removing/replacing special characters
      let title = postData.title
        .replace(/[^\w\s-]/g, "") // Remove all special characters except word chars, spaces, hyphens
        .replace(/\s+/g, "-") // Replace spaces with hyphens
        .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
        .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens

      function formatDate(date) {
        if (dayjs(date).year() < dayjs().year()) {
          return dayjs(date).format("MMMM D, YYYY");
        } else {
          return dayjs(date).format("MMM D");
        }
      }

      let formattedDate = formatDate(postData.date);
      let isoDate = dayjs(postData.date).format("YYYY-MM-DDTHH:mm:ss[Z]");

      let fileName = `./_site/work/${title}.html`;
      let href = `/work/${title}.html`;

      // If no description provided, create one from content excerpt
      if (!postData.description) {
        // Create safe excerpt that handles HTML properly for description fallback
        let tempExcerpt = createSafeExcerpt(postContent);
        // Remove HTML tags and truncate for meta description
        postData.description = tempExcerpt
          .replace(/<[^>]*>/g, "")
          .substring(0, 160);
      }

      // Normalize cover path for absolute URLs (remove relative path indicators)
      if (postData.cover) {
        postData.cover = postData.cover.replace(/^(\.\.\/)+/, "/");
      }

      postData = {
        ...postData,
        fileName,
        href,
        formattedDate,
        isoDate,
        slug: title,
      };

      // create safe excerpt that handles HTML properly
      shortenedContent = createSafeExcerpt(postContent);

      workContent.push({
        content: shortenedContent,
        fullContent: postContent.replace(
          /(\n?\r?)(&lt;--read more--&gt;\n?\r?)(\n?\r?)*/g,
          "",
        ),
        data: postData,
      });
    }
  } catch (e) {
    console.log(e);
  }
  return workContent;
}

// folders in ./content that InGen already gives a meaning to, or whose name
// would clash with a page option - these are never treated as custom collections
const RESERVED_FOLDERS = [
  "assets",
  "posts",
  "work-posts",
  "sections",
  "blog",
  "work",
  "feed",
  "title",
  "content",
  "style",
  "template",
  "folder",
];

// any other folder in ./content is a custom collection named after the folder.
// Returns one entry per collection:
//   folder - the folder name, e.g. "side-projects"
//   key    - its page option and template section, e.g. "sideProjects"
//   maxKey - the page option that limits it, e.g. "maxSideProjects"
//   label  - the default `type` of its items in the feed, e.g. "Side Projects"
//   items  - the collection's entries, newest file first
async function getCollections() {
  let collections = [];

  if (!fs.existsSync("./content")) return collections;

  let folders = fs
    .readdirSync("./content", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter(
      (name) => !name.startsWith(".") && !RESERVED_FOLDERS.includes(name),
    );

  for (let folder of folders) {
    let key = folder.replace(/-([a-z])/g, (g) => g[1].toUpperCase());

    collections.push({
      folder,
      key,
      maxKey: `max${key[0].toUpperCase()}${key.slice(1)}`,
      label: folder
        .split("-")
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join(" "),
      items: await getCollectionItems(folder),
    });
  }

  return collections;
}

// reads the entries of one custom collection. They are listed on pages, and
// when the site has a templates/<folder>.html each one also gets a page of its
// own
async function getCollectionItems(folder) {
  let collectionContent = [];
  let hasTemplate = fs.existsSync(`./templates/${folder}.html`);

  try {
    let items = await fs.readdirSync(`./content/${folder}`).reverse();

    for (let file of items) {
      // only read files ending in .md
      if (!/(.md)$/.test(file)) continue;

      let itemContent = await fs.readFileSync(
        `./content/${folder}/${file}`,
        "utf8",
      );

      // parse options and store to an object
      let dataArray = itemContent
        .split("\n")
        .map((line) => line.replace("\r", ""));
      let itemData = {};

      // Find only the first two occurrences of "---" for front matter
      let firstDelimiter = dataArray.indexOf("---");
      let secondDelimiter = dataArray.indexOf("---", firstDelimiter + 1);

      if (firstDelimiter !== -1 && secondDelimiter !== -1) {
        dataArray
          .splice(firstDelimiter + 1, secondDelimiter - firstDelimiter - 1)
          .forEach((data) => {
            if (data.includes(":")) {
              let key = data.split(":")[0];
              // Convert hyphenated keys to camelCase for template access
              let camelKey = key.replace(/-([a-z])/g, (g) =>
                g[1].toUpperCase(),
              );
              // keep everything after the first ":" so urls stay intact
              let value = data.slice(data.indexOf(":") + 1).trim();
              // Remove surrounding quotes if present
              value = value.replace(/^["']|["']$/g, "");
              itemData[camelKey] = value;
            }
          });
      }
      // removing front matter from content - only remove the first front matter block
      let frontMatterRegex = /^---\r?\n[\s\S]*?\n---\r?\n/;
      itemContent = itemContent.replace(frontMatterRegex, "");
      // render to html
      itemContent = md.render(itemContent);

      let formattedDate =
        dayjs(itemData.date).year() < dayjs().year()
          ? dayjs(itemData.date).format("MMMM D, YYYY")
          : dayjs(itemData.date).format("MMM D");

      // Normalize cover path for absolute URLs (remove relative path indicators)
      if (itemData.cover) {
        itemData.cover = itemData.cover.replace(/^(\.\.\/)+/, "/");
      }

      let isoDate = dayjs(itemData.date).format("YYYY-MM-DDTHH:mm:ss[Z]");

      // If no description provided, create one from content excerpt
      if (!itemData.description) {
        itemData.description = createSafeExcerpt(itemContent)
          .replace(/<[^>]*>/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .substring(0, 160);
      }

      itemData = { ...itemData, formattedDate, isoDate };

      // with a template each item gets its own page - `href` then points to
      // that page, and `link` keeps the original destination
      if (hasTemplate) {
        // Create URL-safe version of title by removing/replacing special characters
        let title = itemData.title
          .replace(/[^\w\s-]/g, "") // Remove all special characters except word chars, spaces, hyphens
          .replace(/\s+/g, "-") // Replace spaces with hyphens
          .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
          .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens

        itemData = {
          ...itemData,
          link: itemData.href,
          fileName: `./_site/${folder}/${title}.html`,
          href: `/${folder}/${title}.html`,
          slug: title,
        };
      }

      collectionContent.push({
        content: createSafeExcerpt(itemContent),
        fullContent: itemContent.replace(
          /(\n?\r?)(&lt;--read more--&gt;\n?\r?)(\n?\r?)*/g,
          "",
        ),
        data: itemData,
      });
    }
  } catch (e) {
    console.log(e);
  }
  return collectionContent;
}

async function getPageContent(path) {
  let content = await fs.readFileSync(path, "utf8");
  // create array from page content to be able to parse options (strips whitespace)
  contentArray = content.split("\n").map((line) => line.replace("\r", ""));

  let options = {};

  // Parses options from md front matter & assigns key/value pairs to options object
  // Find only the first two occurrences of "---" for front matter
  let firstDelimiter = contentArray.indexOf("---");
  let secondDelimiter = contentArray.indexOf("---", firstDelimiter + 1);

  if (firstDelimiter !== -1 && secondDelimiter !== -1) {
    contentArray
      .splice(firstDelimiter + 1, secondDelimiter - firstDelimiter - 1)
      .forEach((option) => {
        if (option.includes(":")) {
          let key = option.split(":")[0];
          // Convert hyphenated keys to camelCase for template access
          let camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
          // checks to see if options is a stylesheet or template
          // will add '.css' or '.html'
          if (key === "template") {
            let value = option.split(":")[1].replace(/\n/, "").trim();
            // Remove surrounding quotes if present
            value = value.replace(/^["']|["']$/g, "");
            options[camelKey] = "./templates/" + value + ".html";
          } else {
            // otherwise define the options literally
            let value = option.split(":")[1].replace(/\n/, "").trim();
            // Remove surrounding quotes if present
            value = value.replace(/^["']|["']$/g, "");
            options[camelKey] = value;
          }
        }
      });
  }

  // sets necessary defaults if user does not specify in md file
  if (!options.template) options.template = "./templates/base.html";
  if (!options.style) options.style = `splendor`;

  // removing front matter from content - only remove the first front matter block
  let frontMatterRegex = /^---\r?\n[\s\S]*?\n---\r?\n/;
  content = content.replace(frontMatterRegex, "");
  // rendering MD to html
  content = md.render(content);

  return {
    options,
    content,
  };
}

module.exports = {
  getSectionContent,
  getPageContent,
  getPosts,
  getworkPosts,
  getCollections,
  getPartials,
};
