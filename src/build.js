const Mustache = require("mustache");
const fs = require("fs-extra");
const path = require("path");
const MarkdownIt = require("markdown-it")();
const skeleton = require("./helpers/skeleton");
const {
  assemblePages,
  savePosts,
  saveworkPosts,
  saveCollections,
} = require("./helpers/assembly");

// resets the character escaping to not escape any chars
// had issues with handlebars escaping '<' and '>' tags in html for some reason
Mustache.escape = function (text) {
  return text;
};

async function build(dirPath = "./content") {
  try {
    let dirContent = fs.readdirSync(dirPath);
    let filesToRender = [];

    // loop over content to add .md files to filesToRender array
    for (let file of dirContent) {
      let isMarkDown = /(.md)$/.test(file);
      if (isMarkDown) {
        filesToRender.push(`${dirPath}/${file}`);
      }
    }
    let pages = await assemblePages(filesToRender);

    await fs.emptyDir("./_site");
    console.log("Cleaning up _site directory...");

    await skeleton();

    // loop over pages and save the output of each to an html file
    for (let page of pages) {
      await fs.outputFile(page.filePath, page.output, { flag: "w+" });
    }

    // save posts to the _site/blog folder in corresponding locations
    await savePosts();

    // save work posts to the _site/work folder in corresponding locations
    await saveworkPosts();

    // save custom collection pages to _site/<folder>, for collections that have a template
    await saveCollections();
  } catch (e) {
    console.log(e);
  }
}

// will build site from content in the /content directory
// all files to be rendered must be in the root of /content and be an .MD file
module.exports = build;

if (require.main === module) build();
