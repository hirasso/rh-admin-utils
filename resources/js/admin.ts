import "@/scss/admin.scss";

import { injectColorThemeVars } from "./admin/injectColorThemeVars.js";
import { initAlpine } from "./admin/alpine.js";
import { initAdminBarButtons } from "./admin/adminBarButtons.js";
import { persistFormState } from "./admin/persistFormState.js";
import { initQtranslateSwitcher } from "./admin/qtranslateSwitcher.js";
import { handleACFWysiwygField } from "./admin/delayedWysiwygFields.js";
import { initACFFlexibleContent } from "./admin/acfFlexibleContent.js";

injectColorThemeVars();
initAlpine();
initAdminBarButtons();
persistFormState();
initQtranslateSwitcher();
handleACFWysiwygField();
initACFFlexibleContent();
