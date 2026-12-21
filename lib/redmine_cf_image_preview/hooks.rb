# frozen_string_literal: true

module RedmineCfImagePreview
  class Hooks < Redmine::Hook::ViewListener
    def view_layouts_base_html_head(_context = {})
      tags = [
        stylesheet_link_tag('cf_image_preview', plugin: 'redmine_cf_image_preview')
      ]

      if RedmineCfImagePreview.enable_lightbox? || RedmineCfImagePreview.enable_attachment_lightbox?
        tags << javascript_include_tag(
          'cf_image_preview',
          plugin: 'redmine_cf_image_preview',
          defer: true,
          data: {
            cf_lightbox: RedmineCfImagePreview.enable_lightbox? ? '1' : '0',
            attachment_lightbox: RedmineCfImagePreview.enable_attachment_lightbox? ? '1' : '0'
          }
        )
      end

      tags.join("\n").html_safe
    end
  end
end
