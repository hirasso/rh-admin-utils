import { addLinkToFileButton } from "./tinymce/linkToFile.js";

const { tinymce } = window;

tinymce.create("tinymce.plugins.rhauTinyMcePlugins", {
  init: (editor: any) => addLinkToFileButton(editor),
  createControl: () => null,
});

tinymce.PluginManager.add(
  "rhauTinyMcePlugins",
  tinymce.plugins.rhauTinyMcePlugins,
);
