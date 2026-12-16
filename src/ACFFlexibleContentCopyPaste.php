<?php

namespace RH\AdminUtils;

use ACF\Pro\Fields\FlexibleContent\Layout;

/**
 * Renders copied flexible content layouts for pasting into another instance of the same field
 */
class ACFFlexibleContentCopyPaste
{
    public const ACTION = 'rhau/acf/fc/render-layout';

    /** Fake post_id holding the pasted value in ACF's local meta */
    private const LOCAL_POST_ID = 'rhau_fc_clipboard';

    public static function init(): void
    {
        add_action('wp_ajax_' . self::ACTION, self::ajax_render_layout(...));
    }

    public static function ajax_render_layout(): void
    {
        $args = wp_parse_args(wp_unslash($_POST), [
            'field_key' => '',
            'layout' => '',
            'prefix' => '',
            'post_id' => 0,
            'value' => '',
        ]);

        if (!acf_verify_ajax()) {
            wp_send_json_error('Invalid nonce', 403);
        }

        if (!self::current_user_can_edit($args['post_id'])) {
            wp_send_json_error('Insufficient permissions', 403);
        }

        $value = json_decode((string) $args['value'], true);

        $html = self::render_layout(
            field_key: (string) $args['field_key'],
            layout_name: (string) $args['layout'],
            prefix: (string) $args['prefix'],
            post_id: $args['post_id'],
            value: \is_array($value) ? $value : [],
        );

        if ($html === null) {
            wp_send_json_error('Invalid layout', 400);
        }

        wp_send_json_success($html);
    }

    /**
     * Render one layout of a flexible content field with the inputs named after $prefix
     */
    public static function render_layout(
        string $field_key,
        string $layout_name,
        string $prefix,
        int|string $post_id,
        array $value,
    ): ?string {
        if (!class_exists(Layout::class) || !preg_match('/^acf(\[[\w-]+\])+$/', $prefix)) {
            return null;
        }

        $field = acf_get_field($field_key);
        if (($field['type'] ?? null) !== 'flexible_content') {
            return null;
        }

        $type = acf_get_field_type('flexible_content');
        $layout = $type->get_layout($layout_name, $field);
        if (!$layout || ($value['acf_fc_layout'] ?? null) !== $layout_name) {
            return null;
        }

        self::setup_edit_screen_context($post_id);

        /** Simulate a save into local meta and load it back, like ACF blocks */
        acf_setup_meta([$field_key => ['row-0' => $value]], self::LOCAL_POST_ID);
        $loaded = acf_get_value(self::LOCAL_POST_ID, $field)[0] ?? [];
        /** Nested flexible content fields read their layout meta from here */
        $type->pre_render_fields([], self::LOCAL_POST_ID);

        $field['name'] = $prefix;

        ob_start();
        new Layout(
            $field,
            $layout,
            uniqid(),
            $loaded,
            !empty($value['acf_fc_layout_disabled']),
            (string) ($value['acf_fc_layout_custom_label'] ?? ''),
        )->render();
        $html = ob_get_clean();

        acf_reset_meta(self::LOCAL_POST_ID);

        return $html;
    }

    private static function current_user_can_edit(int|string $post_id): bool
    {
        ['type' => $type, 'id' => $id] = acf_decode_post_id($post_id);

        return match ($type) {
            'post' => current_user_can('edit_post', $id),
            'term' => current_user_can('edit_term', $id),
            'user' => current_user_can('edit_user', $id),
            default => current_user_can('edit_posts'),
        };
    }

    /**
     * Mimic the edit screen for context-dependent `acf/prepare_field` filters
     */
    private static function setup_edit_screen_context(int|string $post_id): void
    {
        acf_set_form_data('post_id', $post_id);

        $info = acf_decode_post_id($post_id);
        $post = $info['type'] === 'post' ? get_post($info['id']) : null;
        if (!$post) {
            return;
        }

        $GLOBALS['post'] = $post;
        $GLOBALS['typenow'] = $post->post_type;
        setup_postdata($post);
    }
}
