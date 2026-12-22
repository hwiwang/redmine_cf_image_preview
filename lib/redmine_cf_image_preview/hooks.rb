# frozen_string_literal: true

module RedmineCfImagePreview
  class Hooks < Redmine::Hook::ViewListener
    def view_layouts_base_html_head(_context = {})
      cf_flag = RedmineCfImagePreview.enable_lightbox? ? '1' : '0'
      attachment_flag = RedmineCfImagePreview.enable_attachment_lightbox? ? '1' : '0'

      tags = [
        stylesheet_link_tag('cf_image_preview', plugin: 'redmine_cf_image_preview')
      ]

      if RedmineCfImagePreview.enable_lightbox? || RedmineCfImagePreview.enable_attachment_lightbox?
        asset_path =
          if respond_to?(:javascript_path)
            javascript_path('cf_image_preview', plugin: 'redmine_cf_image_preview')
          else
            "/plugin_assets/redmine_cf_image_preview/javascripts/cf_image_preview.js"
          end

        script_tag = content_tag(
          :script,
          '',
          src: asset_path,
          defer: true,
          'data-cf-lightbox': cf_flag,
          'data-attachment-lightbox': attachment_flag
        )
        config_meta = content_tag(
          :meta,
          nil,
          name: 'redmine-cf-image-preview',
          content: "#{cf_flag}:#{attachment_flag}",
          'data-cf-lightbox': cf_flag,
          'data-attachment-lightbox': attachment_flag
        )

        tags << script_tag
        tags << config_meta
      end

      tags.join("\n").html_safe
    end
  end
end
