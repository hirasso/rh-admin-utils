/**
 * Initialize delayed ACF WYSIWYG fields once they are scrolled into view
 * @see https://www.advancedcustomfields.com/resources/javascript-api/#actions-ready_field
 */
export function handleACFWysiwygField() {
  window.acf?.addAction("ready_field/type=wysiwyg", (field: any) => {
    const $wrap = field.$control();
    if (!$wrap.hasClass("delay")) return;

    $wrap.find(".acf-editor-toolbar").text("Initializing Editor ...");

    field.addAction("load", () => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          $wrap.trigger("mousedown");
          observer.disconnect();
        },
        { rootMargin: "300px 0px" },
      );
      observer.observe($wrap[0]);
    });
  });
}
