<?php

namespace RH\AdminUtils\Tests\SetupPlugin;

use Exception;
use Extended\ACF\Fields\FlexibleContent;
use Extended\ACF\Fields\Image;
use Extended\ACF\Fields\Layout;
use Extended\ACF\Fields\Repeater;
use Extended\ACF\Fields\Text;
use Extended\ACF\Fields\Textarea;
use Extended\ACF\Fields\URL;
use Extended\ACF\Fields\WYSIWYGEditor;
use Extended\ACF\Location;
use WP_Post;

/** Exit if accessed directly */
if (!\defined('ABSPATH')) {
    exit;
}

/**
 * Setup context to run e2e tests against
 */
final class TestsSetup
{
    protected WP_Post $testPage;

    /**
     * @var array{
     *  key: string
     * } $fieldGroup
     */
    protected array $fieldGroup;

    public function __construct()
    {
        \add_filter('pre_http_request', [$this, 'fakeGitHubApi'], 10, 3);

        if (!function_exists('register_field_group')) {
            return;
        }

        $this->testPage = $this->getTestPage();
        $this->fieldGroup = $this->setupTestFieldGroup();
        \add_action('init', [$this, 'setupFieldsPostType']);

        \add_filter('render_block', [$this, 'renderBlock'], 10, 2);
    }

    /**
     * Inject test content after the post title
     *
     * @param array{
     *   blockName: string
     * } $block
     */
    public function renderBlock(string $content, array $block): string
    {
        if ($block['blockName'] !== 'core/post-title') {
            return $content;
        }

        \ob_start(); ?>

        <?= $content ?>

        <?php return \ob_get_clean();
    }

    /**
     * Get a test page to hold the frontend form for e2e tests
     */
    protected function getTestPage(): ?WP_Post
    {
        /**
         * First, try an existing post
         * @var ?int $postID
         */
        $postID = \get_posts([
            'post_type' => 'page',
            'post_status' => 'any',
            'meta_query' => [
                'key' => 'e2e_test_page',
                'value' => '1'
            ],
            'fields' => 'ids',
        ])[0] ?? null;

        /**
         * Create one if none exists
         */
        if (!$postID) {
            $postID = \wp_insert_post([
                'post_type' => 'page',
            ]);
        }

        if (\is_wp_error($postID)) {
            throw new Exception($postID->get_error_message());
        }

        /**
         * Set post properties here
         */
        \wp_update_post([
            'ID' => $postID,
            'post_title' => 'Test Page',
            'post_name' => 'test-page',
            'post_status' => 'publish',
            'meta_input' => [
                'e2e_test_page' => true
            ]
        ]);

        return \get_post($postID);
    }

    /**
     * @return array<string, mixed>
     */
    protected function setupTestFieldGroup(): array
    {
        return \register_extended_field_group([
            'title' => 'Test Field Group',
            'fields' => [
                Text::make('First Name')
                    ->column(50)
                    ->required(),

                Text::make('Last Name')
                    ->column(50)
                    ->required(),

                Textarea::make('Message'),

                Image::make('An Image'),

                Repeater::make('Some Links')
                    ->fields([
                        URL::make('Link')
                            ->required(),
                    ])
                    ->minRows(1),

            ],
            'location' => [
                Location::where('post_type', 'page'),
            ],
            'position' => 'acf_after_title',
            'style' => 'default',
            'active' => true
        ]);
    }

    /**
     * A classic-editor post type with the custom field settings, free of required fields
     */
    public function setupFieldsPostType(): void
    {
        \register_post_type('rhau_fields', [
            'public' => true,
            'supports' => ['title'],
            'label' => 'Field Tests',
        ]);

        \register_extended_field_group([
            'title' => 'Custom Field Settings',
            'fields' => [
                Textarea::make('Code')
                    ->withSettings(['rhau_code_field' => 'json']),
                Text::make('Masked')
                    ->withSettings(['rhau_mask_field' => '99/99/9999']),
                FlexibleContent::make('Single Layout')
                    ->layouts([
                        Layout::make('Text')->fields([Text::make('Text')]),
                    ]),
                FlexibleContent::make('Two Layouts')
                    ->layouts([
                        Layout::make('Text')->fields([Text::make('Text')]),
                        Layout::make('Image')->fields([Image::make('Image')]),
                    ]),
            ],
            'location' => [
                Location::where('post_type', 'rhau_fields'),
            ],
        ]);

        $this->setupClipboardFields();
    }

    /**
     * Two seamless clones of the same flexible content field
     */
    protected function setupClipboardFields(): void
    {
        \register_extended_field_group([
            'title' => 'Shared Sections',
            'active' => false,
            'fields' => [
                FlexibleContent::make('Sections')
                    ->key('field_rhau_sections')
                    ->layouts([
                        Layout::make('Test Block')->fields([
                            WYSIWYGEditor::make('Content'),
                            Image::make('Image'),
                            Repeater::make('Links')->fields([Text::make('Link Text')]),
                            FlexibleContent::make('Notes')->layouts([
                                Layout::make('Note')->fields([Text::make('Note')]),
                            ]),
                        ]),
                        Layout::make('Quote')->fields([Text::make('Quote')]),
                    ]),
            ],
            'location' => [
                Location::where('post_type', 'rhau_fields'),
            ],
        ]);

        $clone = fn (string $name) => [
            'key' => "field_rhau_{$name}",
            'label' => $name,
            'name' => $name,
            'type' => 'clone',
            'clone' => ['field_rhau_sections'],
            'display' => 'seamless',
            'prefix_label' => 0,
            'prefix_name' => 1,
        ];

        \acf_add_local_field_group([
            'key' => 'group_rhau_clipboard',
            'title' => 'Clipboard',
            'fields' => [$clone('section_a'), $clone('section_b')],
            'location' => [[[
                'param' => 'post_type',
                'operator' => '==',
                'value' => 'rhau_fields',
            ]]],
        ]);
    }

    /**
     * Serve a fake latest release to the UpdateChecker, 404 for its other GitHub requests
     */
    public function fakeGitHubApi(mixed $response, array $args, string $url): mixed
    {
        $repo = 'https://api.github.com/repos/hirasso/rh-admin-utils/';
        if (!\str_starts_with($url, $repo)) {
            return $response;
        }

        if (!\str_starts_with($url, "{$repo}releases/latest")) {
            return ['response' => ['code' => 404, 'message' => 'Not Found'], 'body' => '', 'headers' => [], 'cookies' => []];
        }

        $body = \wp_json_encode([
            'tag_name' => 'v999.0.0',
            'name' => 'v999.0.0',
            'body' => 'Fake release',
            'draft' => false,
            'prerelease' => false,
            'created_at' => '2030-01-01T00:00:00Z',
            'published_at' => '2030-01-01T00:00:00Z',
            'zipball_url' => "{$repo}zipball/v999.0.0",
            'assets' => [[
                'name' => 'rh-admin-utils.zip',
                'url' => "{$repo}releases/assets/1",
                'browser_download_url' => 'https://github.com/hirasso/rh-admin-utils/releases/download/v999.0.0/rh-admin-utils.zip',
                'download_count' => 0,
            ]],
        ]);

        return ['response' => ['code' => 200, 'message' => 'OK'], 'body' => $body, 'headers' => [], 'cookies' => []];
    }

}
