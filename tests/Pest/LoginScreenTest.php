<?php

namespace RH\AdminUtils\Tests\Pest;

use RH\AdminUtils\LoginScreen;

class LoginScreenTest extends IntegrationTestCase
{
    private function login_redirect(string $redirect_to, string $role): string
    {
        $user = $this->factory()->user->create_and_get(['role' => $role]);
        return apply_filters('login_redirect', $redirect_to, $redirect_to, $user);
    }

    private function create_preview_user(): void
    {
        (new \ReflectionMethod(LoginScreen::class, 'create_preview_user'))->invoke(null);
    }

    public function test_header_links_to_site(): void
    {
        $this->assertSame(home_url(), apply_filters('login_headerurl', 'https://wordpress.org/'));
        $this->assertSame(get_bloginfo('name'), apply_filters('login_headertext', 'Powered by WordPress'));
    }

    public function test_subscriber_is_sent_to_frontend_instead_of_admin(): void
    {
        $this->assertSame(home_url(), $this->login_redirect(admin_url(), 'subscriber'));
        $this->assertSame(home_url(), $this->login_redirect(admin_url('profile.php'), 'subscriber'));
        $this->assertSame(home_url(), $this->login_redirect('', 'subscriber'));
    }

    public function test_subscriber_keeps_frontend_redirect(): void
    {
        $url = home_url('/private-post/');
        $this->assertSame($url, $this->login_redirect($url, 'subscriber'));
    }

    public function test_editor_keeps_admin_redirect(): void
    {
        $this->assertSame(admin_url(), $this->login_redirect(admin_url(), 'editor'));
    }

    public function test_failed_login_leaves_redirect_untouched(): void
    {
        $error = new \WP_Error('invalid_username');
        $this->assertSame(admin_url(), apply_filters('login_redirect', admin_url(), admin_url(), $error));
    }

    public function test_preview_user_is_opt_in(): void
    {
        $this->create_preview_user();
        $this->assertFalse(get_user_by('login', 'preview'));

        add_filter('rhau/login/create_preview_user', '__return_true');
        $this->create_preview_user();
        $user = get_user_by('login', 'preview');
        $this->assertInstanceOf(\WP_User::class, $user);
        $this->assertSame(['subscriber'], $user->roles);
    }
}
