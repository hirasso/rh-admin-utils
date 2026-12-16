const $ = window.jQuery;
const acf = window.acf;

const STORAGE_KEY = "rhau-acf-fc-clipboard";
const PAYLOAD_TYPE = "rhau-acf-fc-layout";
const CLIPBOARD_LAYOUT = "rhau-clipboard";
const COPY_ACTION = "rhau-copy-layout";

/** The layout whose "More layout actions" menu was opened last */
let $menuLayout = $();

/**
 * Enhancements for ACF flexible content fields:
 * - skip the layout popup of single-layout fields
 * - copy layouts and paste them into another instance of the same field
 */
export default function initACFFlexibleContent() {
  if (typeof acf?.getField !== "function") return;

  $(() => patchFieldType());
  document.addEventListener("click", onClickCapture, true);
}

/**
 * Wraps internal methods of ACF's flexible content field type
 */
function patchFieldType() {
  const proto = acf.getFieldType("flexible_content")?.prototype;
  if (!proto) return;

  const { getPopupHTML, getMoreLayoutActionsHTML, add } = proto;

  proto.getPopupHTML = function (...args) {
    const html = getPopupHTML.apply(this, args);
    const payload = getCompatiblePayload(this);
    if (!payload) return html;

    const $popup = $(html);
    const $link = $(`<a href="#" data-layout="${CLIPBOARD_LAYOUT}">`).text(
      `From Clipboard: ${payload.label}`,
    );
    $popup.append($("<li>").append($link));
    return $popup.prop("outerHTML");
  };

  proto.getMoreLayoutActionsHTML = function (...args) {
    const $menu = $(getMoreLayoutActionsHTML.apply(this, args).trim());
    $menu.append(
      `<li><a class="rhau-copy-layout" data-action="${COPY_ACTION}" href="#" role="menuitem">Copy</a></li>`,
    );
    return $menu.prop("outerHTML");
  };

  proto.add = function (args, ...rest) {
    if (args?.layout !== CLIPBOARD_LAYOUT) return add.call(this, args, ...rest);
    pasteLayout(this, args.before);
    return false;
  };
}

/**
 * Capturing listener, so it runs before ACF's handlers
 */
function onClickCapture(e) {
  const target = e.target.closest?.(
    `[data-name="add-layout"], [data-name="more-layout-actions"], [data-action="${COPY_ACTION}"]`,
  );
  if (!target) return;

  if (target.dataset.name === "add-layout") return onClickAdd(e, target);
  if (target.dataset.name === "more-layout-actions") {
    $menuLayout = $(target).closest(".layout");
    return;
  }

  e.preventDefault();
  copyLayout($menuLayout);
}

/**
 * Skip the layout popup of flexible content fields with only one layout,
 * unless a compatible layout is in the clipboard
 */
function onClickAdd(e, button) {
  const $button = $(button);
  const $field = $button.closest(".acf-field-flexible-content");
  if (!$field.length) return;

  const field = acf.getField($field);
  /** Let ACF show its notices */
  if (!field?.allowAdd?.()) return;
  if (getCompatiblePayload(field)) return;

  const $layouts = $(field.getPopupHTML()).find("[data-layout]");
  if ($layouts.length !== 1 || $layouts.hasClass("disabled")) return;

  e.preventDefault();
  e.stopPropagation();

  /** Mirror ACF's positioning from `onClickAdd` */
  const context = $button.data("context");
  let before = false;
  if (context === "layout") before = $button.closest(".layout");
  if (context === "top-actions") before = field.$layouts().first();

  field.add({
    layout: $layouts.data("layout"),
    before: before?.length ? before : false,
  });
}

/**
 * Store a layout's value in localStorage
 */
function copyLayout($layout) {
  const field = acf.getField($layout.closest(".acf-field-flexible-content"));
  if (!field) return;

  /** Sync WYSIWYG editors into their textareas */
  window.tinymce?.triggerSave();

  const name = getLayoutInputName($layout);
  const customLabel = $layout.find(".acf-fc-layout-custom-label:first").val();
  const payload = {
    type: PAYLOAD_TYPE,
    v: 1,
    fieldKey: field.get("key"),
    layout: $layout.data("layout"),
    label: customLabel || $layout.data("label"),
    value: acf.serialize($layout, name.replace(/\[acf_fc_layout\]$/, "")),
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

  acf.newTooltip({
    text: "Copied",
    timeout: 1000,
    target: $layout.find('[data-name="more-layout-actions"]:first'),
  });
}

/**
 * Render the clipboard layout on the server and insert it like ACF's `add`
 */
async function pasteLayout(field, before) {
  const payload = getCompatiblePayload(field);
  if (!payload) return;

  const cloneName = getLayoutInputName(field.$clone(payload.layout));
  const response = await $.ajax({
    url: acf.get("ajaxurl"),
    type: "post",
    dataType: "json",
    data: acf.prepareForAjax({
      action: "rhau/acf/fc/render-layout",
      field_key: payload.fieldKey,
      layout: payload.layout,
      prefix: cloneName.replace(/\[acfcloneindex\]\[acf_fc_layout\]$/, ""),
      value: JSON.stringify(payload.value),
    }),
  }).catch((xhr) => xhr.responseJSON);

  if (!response?.success) {
    field.showNotice({ text: "Pasting the layout failed", type: "error" });
    return;
  }
  if (!field.allowAdd()) return;

  /** Keep `<script type="text-html">` templates of nested fields */
  const $layout = $($.parseHTML(response.data.trim(), document, true));
  if (before?.length) before.before($layout);
  else field.$layoutsWrap().append($layout);

  acf.doAction("append", $layout);
  field.render();
  field.$input().trigger("change");
  field.setActiveLayout($layout);
  acf.focusAttention($layout);
}

function getLayoutInputName($layout) {
  return $layout.children('input[name$="[acf_fc_layout]"]').attr("name") ?? "";
}

function getPayload() {
  try {
    const payload = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return payload?.type === PAYLOAD_TYPE && payload.v === 1 ? payload : null;
  } catch {
    return null;
  }
}

/**
 * Get the clipboard payload, if it can be pasted into the field
 */
function getCompatiblePayload(field) {
  const payload = getPayload();
  if (!payload || payload.fieldKey !== field.get("key")) return null;

  const $clone = field.$clone(payload.layout);
  if (!$clone.length || !field.allowAdd()) return null;

  const max = $clone.data("max");
  if (max && field.countLayouts(payload.layout) >= max) return null;

  return payload;
}
