<?php

namespace RH\AdminUtils;

use WP_Error;
use WP_User;

/**
 * Login screen branding and frontend-only users
 */
class LoginScreen
{
    public static function init(): void
    {
        add_filter('login_headerurl', fn () => home_url());
        add_filter('login_headertext', fn () => get_bloginfo('name'));
        add_action('login_enqueue_scripts', self::enqueue_assets(...));
        add_filter('login_redirect', self::login_redirect(...), 10, 3);
        add_action('admin_init', self::create_preview_user(...));
        add_action('admin_init', self::redirect_frontend_only_user(...), 11);
        add_action('after_setup_theme', self::after_setup_theme(...));
    }

    /**
     * Help detecting conflicts
     */
    private static function after_setup_theme(): void
    {
        if (class_exists('\Site\Base\LoginHelper')) {
            rhau()->throw_in_dev('[rh-admin-utils] Please remove the class \Site\Base\LoginHelper. It conflicts with this plugin.', \Error::class);
        }
    }

    private static function enqueue_assets(): void
    {
        wp_enqueue_style('rhau-login', rhau()->asset_uri('assets/rhau-login.css'), [], null);
    }

    /**
     * Users who can't edit posts have no business in the admin
     */
    public static function is_frontend_only_user(WP_User $user): bool
    {
        return (bool) apply_filters(
            'rhau/login/is_frontend_only_user',
            $user->exists() && !user_can($user, 'edit_posts'),
            $user,
        );
    }

    /**
     * Send frontend-only users to the homepage after login
     */
    private static function login_redirect(
        string $redirect_to,
        string $requested_redirect_to,
        WP_User|WP_Error $user,
    ): string {
        if (!$user instanceof WP_User || !self::is_frontend_only_user($user)) {
            return $redirect_to;
        }

        if ($redirect_to && !str_starts_with($redirect_to, admin_url())) {
            return $redirect_to;
        }

        return home_url();
    }

    /**
     * Keep frontend-only users out of the admin
     */
    private static function redirect_frontend_only_user(): void
    {
        global $pagenow;

        if (wp_doing_ajax() || $pagenow === 'admin-post.php') {
            return;
        }

        if (!self::is_frontend_only_user(wp_get_current_user())) {
            return;
        }

        rhau()->redirect(home_url());
    }

    /**
     * Opt-in: create a subscriber "preview" with password "preview"
     */
    private static function create_preview_user(): void
    {
        if (!apply_filters('rhau/login/create_preview_user', false)) {
            return;
        }

        if (get_user_by('login', 'preview')) {
            return;
        }

        wp_insert_user([
            'user_login' => 'preview',
            'user_pass' => 'preview',
            'role' => 'subscriber',
        ]);
    }
}
