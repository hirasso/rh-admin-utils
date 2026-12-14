<?php

namespace RH\AdminUtils;

use YahnisElsts\PluginUpdateChecker\v6\PucFactory;

/**
 * Check for Updates using Plugin Update Checker
 * @see https://github.com/YahnisElsts/plugin-update-checker
 */
class UpdateChecker
{
    public static function init(string $entryPoint)
    {
        self::loadLibrary();

        /** Prevent duplication of updates in rh-updater */
        add_filter("rh-updater/allow/slug=rh-admin-utils", "__return_false");

        /** get owner and name from the composer.json */
        $composerJSON = json_decode(file_get_contents(baseDir() . "/composer.json"));
        [$owner, $name] = explode("/", $composerJSON->name);

        /** build the update checker */
        $checker = PucFactory::buildUpdateChecker(
            "https://github.com/$owner/$name/",
            $entryPoint,
            $name,
        );

        $checker->setBranch('main');

        /** Remove PUC hooks before the plugin files get deleted */
        register_deactivation_hook($entryPoint, [$checker, 'removeHooks']);

        if ($token = static::getGitHubToken()) {
            $checker->setAuthentication($token);
        }

        /**
         * Expect a "$name.zip" attached to every release
         * @var \YahnisElsts\PluginUpdateChecker\v6p0\Vcs\GitHubApi $api
         */
        $api = $checker->getVcsApi();
        $api->enableReleaseAssets("/$name\.zip/i", $api::REQUIRE_RELEASE_ASSETS);

        $checker->addFilter('vcs_update_detection_strategies', [static::class, 'update_strategies'], 999);
    }

    /**
     * Load the bundled copy of plugin-update-checker (excluded from prefixing, so no autoload entry).
     * Other copies on the site are fine: PUC guards its classes and uses the newest loaded version.
     */
    private static function loadLibrary(): void
    {
        require_once baseDir() . '/vendor-prefixed/yahnis-elsts/plugin-update-checker/plugin-update-checker.php';
    }

    /**
     * Get the RHAU_GITHUB_TOKEN for authenticated GitHub requests
     */
    public static function getGitHubToken(): ?string
    {
        if (
            defined('RHAU_GITHUB_TOKEN')
            && is_string(\RHAU_GITHUB_TOKEN)
            && !empty(trim(\RHAU_GITHUB_TOKEN))
        ) {
            return \RHAU_GITHUB_TOKEN;
        }
        return null;
    }

    /**
     * Only keep the "latest_release" strategy
     */
    public static function update_strategies(array $strategies): array
    {
        return ['latest_release' => $strategies['latest_release']];
    }
}
