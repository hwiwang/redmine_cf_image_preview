# frozen_string_literal: true

Redmine::Plugin.register :redmine_cf_image_preview do
  name 'Redmine Custom Field Image Preview'
  author 'hwiwang'
  description 'Render inline image previews for Attachment-type custom fields with optional lightbox viewer.'
  version '1.1.0'
  url ['https://github.com', 'hwiwang', 'redmine_cf_image_preview'].join('/')
  author_url 'https://github.com/hwiwang'
  requires_redmine version_or_higher: '5.0'

  settings default: {
    'thumbnail_size' => '160',
    'list_max_height' => '40',
    'show_filename' => '0',
    'enable_lightbox' => '1',
    'enable_attachment_lightbox' => '1'
  }, partial: 'settings/cf_image_preview_settings'
end

require_relative 'lib/redmine_cf_image_preview'

# Redmine 5/6/7 PluginLoader runs init.rb via `load` inside a `to_prepare` block
# on both initial boot and development reloads.
RedmineCfImagePreview.setup!
