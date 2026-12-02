<?php

namespace RH\AdminUtils\Tests\Pest;

/** The wordpress plugins directory, deducted from this bootstrap file */
$pluginsDir = \dirname(\dirname(\dirname(__DIR__)));

/** Load wp-env's config file in the container, but still use our own wp-phpunit */
\putenv('WP_PHPUNIT__TESTS_CONFIG=/wordpress-phpunit/wp-tests-config.php');

/** Own table prefix, else the test install wipes the wp-env site (same DB) */
\putenv('WORDPRESS_TABLE_PREFIX=phpunit_');

/** Composer autoloader must be loaded before WP_PHPUNIT__DIR will be available */
require_once "$pluginsDir/rh-admin-utils/vendor/autoload.php";

/** Proviate access to the function `tests_add_filter()` */
require_once \getenv('WP_PHPUNIT__DIR') . '/includes/functions.php';

/** Manually load plugin files required for tests. */
\tests_add_filter('muplugins_loaded', function () use ($pluginsDir) {
    /** require ACF, which is a dependency of ACFML */
    require_once("$pluginsDir/advanced-custom-fields-pro/acf.php");
    /** require the User Switching plugin, whose `switch_to_user` capability is restricted by TrustedAdmins */
    require_once("$pluginsDir/user-switching/user-switching.php");
    /** require the main plugin file */
    require_once("$pluginsDir/rh-admin-utils/rh-admin-utils.php");
});

/** Start up the WP testing environment. */
require_once \getenv('WP_PHPUNIT__DIR') . '/includes/bootstrap.php';
