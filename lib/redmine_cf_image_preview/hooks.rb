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
        config_meta = tag(
          :meta,
          name: 'redmine-cf-image-preview',
          content: "#{cf_flag}:#{attachment_flag}",
          'data-cf-lightbox' => cf_flag,
          'data-attachment-lightbox' => attachment_flag
        )

        tags << config_meta
        tags << javascript_include_tag('cf_image_preview', plugin: 'redmine_cf_image_preview', defer: true)
      end

      tags.join("\n").html_safe
    end
  end
end
