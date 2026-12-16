const $ = jQuery;

/**
 * Mirror the post's publish/save buttons in the admin bar
 */
export function initAdminBarButtons() {
  $(() => {
    $("#submitdiv").addClass("rhau-enabled");

    const $rhPublish = mirrorButton("#publish", "#wp-admin-bar-rh-publish a");
    const $rhSave = mirrorButton("#save-post", "#wp-admin-bar-rh-save a");

    window.acf?.addFilter?.("validation_complete", (json: any) => {
      if (json.errors) {
        $rhPublish.removeClass("is-disabled");
        $rhSave.removeClass("is-disabled");
      }
      return json;
    });
  });
}

/**
 * Make an admin bar button click a visible #submitdiv button, or remove it
 */
function mirrorButton(source: string, target: string) {
  const $source = $(`#submitdiv input${source}:visible`);
  const $target = $(target);

  if (!$source.length) {
    $target.parent().remove();
    return $target;
  }

  $target.text(String($source.val())).on("click", (e) => {
    e.preventDefault();
    $source.trigger("click");
    $target.addClass("is-disabled");
  });

  return $target;
}
