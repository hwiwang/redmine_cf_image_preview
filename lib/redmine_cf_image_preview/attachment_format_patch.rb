# frozen_string_literal: true

module RedmineCfImagePreview
  module AttachmentFormatPatch
    def formatted_custom_value(view, custom_value, html = false)
      return super unless html

      attachment = cast_value(custom_value.custom_field, custom_value.value)
      return super unless RedmineCfImagePreview.previewable_image?(attachment)

      render_image_preview(view, attachment)
    end

    private

    def render_image_preview(view, attachment)
      thumb_size = RedmineCfImagePreview.thumbnail_size
      preview_src =
        if attachment.thumbnailable?
          view.thumbnail_path(attachment, size: thumb_size)
        else
          view.download_named_attachment_path(attachment, attachment.filename)
        end

      full_src = view.download_named_attachment_path(attachment, attachment.filename)
      detail_href = view.attachment_path(attachment)

      img_tag = view.image_tag(
        preview_src,
        alt: attachment.filename,
        loading: 'lazy',
        class: 'cf-image-preview-thumb',
        style: "--cf-thumb-size: #{thumb_size}px; --cf-list-max-height: #{RedmineCfImagePreview.list_max_height}px;"
      )

      link_attrs = {
        title: attachment.filename,
        class: 'cf-image-preview-link',
        data: {
          cf_lightbox: RedmineCfImagePreview.enable_lightbox? ? '1' : '0',
          full_src: full_src,
          filename: attachment.filename
        }
      }

      preview_link = view.link_to(img_tag, detail_href, link_attrs)

      view.content_tag(:div, class: 'cf-image-preview') do
        if RedmineCfImagePreview.show_filename?
          caption = view.content_tag(:div, class: 'cf-image-preview-caption') do
            view.link_to_attachment(attachment, download: true)
          end
          preview_link + caption
        else
          preview_link
        end
      end
    end
  end
end
