# frozen_string_literal: true

module RedmineCfImagePreview
  DEFAULT_THUMBNAIL_SIZE = 160
  DEFAULT_LIST_MAX_HEIGHT = 40
  IMAGE_EXTENSIONS = %w[
    .jpg .jpeg .jpe .jfif
    .png
    .gif
    .bmp
    .webp
    .avif
    .svg
    .ico
    .tif .tiff
    .heic .heif
  ].freeze

  def self.setup!
    require_relative 'redmine_cf_image_preview/attachment_format_patch'
    require_relative 'redmine_cf_image_preview/hooks'

    target = Redmine::FieldFormat::AttachmentFormat
    unless target.included_modules.include?(AttachmentFormatPatch)
      target.prepend(AttachmentFormatPatch)
    end
  end

  def self.previewable_image?(attachment)
    return false unless attachment.is_a?(Attachment)
    return true if attachment.image?
    return true if attachment.content_type.to_s.downcase.start_with?('image/')

    ext = File.extname(attachment.filename.to_s).downcase
    IMAGE_EXTENSIONS.include?(ext)
  end

  def self.settings
    Setting.plugin_redmine_cf_image_preview.is_a?(Hash) ? Setting.plugin_redmine_cf_image_preview : {}
  end

  def self.thumbnail_size
    size = settings['thumbnail_size'].to_i
    size.positive? ? size.clamp(40, 800) : DEFAULT_THUMBNAIL_SIZE
  end

  def self.list_max_height
    height = settings['list_max_height'].to_i
    height.positive? ? height.clamp(20, 200) : DEFAULT_LIST_MAX_HEIGHT
  end

  def self.show_filename?
    settings['show_filename'].to_s == '1'
  end

  def self.enable_lightbox?
    settings.fetch('enable_lightbox', '1').to_s == '1'
  end

  def self.enable_attachment_lightbox?
    settings.fetch('enable_attachment_lightbox', '1').to_s == '1'
  end
end
