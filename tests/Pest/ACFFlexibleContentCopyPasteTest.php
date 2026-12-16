<?php

namespace RH\AdminUtils\Tests\Pest;

use RH\AdminUtils\ACFFlexibleContentCopyPaste;

class ACFFlexibleContentCopyPasteTest extends IntegrationTestCase
{
    private const PREFIX = 'acf[field_outer][row-1][field_clone_field_sections]';

    public function set_up(): void
    {
        parent::set_up();

        acf_add_local_field_group([
            'key' => 'group_copy_paste_test',
            'title' => 'Copy Paste Test',
            'fields' => [[
                'key' => 'field_sections',
                'name' => 'sections',
                'type' => 'flexible_content',
                'layouts' => [[
                    'key' => 'layout_text',
                    'name' => 'text',
                    'label' => 'Text',
                    'display' => 'block',
                    'sub_fields' => [
                        ['key' => 'field_text', 'name' => 'text', 'type' => 'text'],
                        [
                            'key' => 'field_rows',
                            'name' => 'rows',
                            'type' => 'repeater',
                            'sub_fields' => [['key' => 'field_row_text', 'name' => 'row_text', 'type' => 'text']],
                        ],
                    ],
                ]],
            ]],
            'location' => [[['param' => 'post_type', 'operator' => '==', 'value' => 'post']]],
        ]);
    }

    public function tear_down(): void
    {
        acf_remove_local_field_group('group_copy_paste_test');
        parent::tear_down();
    }

    private function request(?string $nonce): array
    {
        $_POST = $_REQUEST = [
            'nonce' => $nonce,
            'field_key' => 'field_sections',
            'layout' => 'text',
            'prefix' => self::PREFIX,
            'post_id' => $this->factory()->post->create(),
            'value' => wp_json_encode([
                'acf_fc_layout' => 'text',
                'acf_fc_layout_custom_label' => 'Renamed',
                'field_text' => 'Hello',
                'field_rows' => ['row-0' => ['field_row_text' => 'first'], 'row-1' => ['field_row_text' => 'second']],
            ]),
        ];

        add_filter('wp_doing_ajax', '__return_true');
        add_filter('wp_die_ajax_handler', fn () => fn () => throw new \WPAjaxDieContinueException());
        ACFFlexibleContentCopyPaste::init();

        ob_start();
        try {
            do_action('wp_ajax_' . ACFFlexibleContentCopyPaste::ACTION);
        } catch (\WPAjaxDieContinueException) {
        }

        return json_decode(ob_get_clean(), true);
    }

    public function test_rejects_invalid_nonce(): void
    {
        wp_set_current_user($this->factory()->user->create(['role' => 'editor']));

        $this->assertFalse($this->request('invalid')['success']);
    }

    public function test_rejects_users_who_cannot_edit_the_post(): void
    {
        wp_set_current_user($this->factory()->user->create(['role' => 'subscriber']));

        $this->assertFalse($this->request(wp_create_nonce('acf_nonce'))['success']);
    }

    public function test_renders_the_layout_with_the_target_prefix(): void
    {
        wp_set_current_user($this->factory()->user->create(['role' => 'editor']));

        $response = $this->request(wp_create_nonce('acf_nonce'));
        $html = $response['data'];

        $this->assertTrue($response['success']);
        $this->assertMatchesRegularExpression('/name="' . preg_quote(esc_attr(self::PREFIX)) . '\[row-\w+\]\[field_text\]" value="Hello"/', $html);
        $this->assertMatchesRegularExpression('/\[field_rows\]\[row-0\]\[field_row_text\]" value="first"/', $html);
        $this->assertMatchesRegularExpression('/\[field_rows\]\[row-1\]\[field_row_text\]" value="second"/', $html);
        $this->assertStringContainsString('data-renamed="1"', $html);
    }
}
