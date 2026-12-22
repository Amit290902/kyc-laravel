'use client';

import { useRef, useEffect, useState, useId } from 'react';
import {
  Loader2,
  CheckCircle2,
  Plus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash2,
  X,
  Image as ImageIcon,
  Sliders,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
}

declare global {
  interface Window {
    CKEDITOR?: any;
  }
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write content here...',
  minHeight = 260,
}: RichTextEditorProps) {
  const rawId = useId();
  const editorId = `ckeditor_${rawId.replace(/[^a-zA-Z0-9]/g, '_')}`;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const instanceRef = useRef<any>(null);
  const isUpdatingFromEditorRef = useRef(false);

  const [loaded, setLoaded] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Active Image Option Tray State
  const [selectedImg, setSelectedImg] = useState<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState<number>(50);
  const [imgAlign, setImgAlign] = useState<'left' | 'center' | 'right'>('center');
  const selectedImgRef = useRef<HTMLImageElement | null>(null);

  // Select an image and read its current attributes
  function selectImage(imgEl: HTMLImageElement | null) {
    if (selectedImgRef.current && selectedImgRef.current !== imgEl) {
      try {
        selectedImgRef.current.style.outline = 'none';
        selectedImgRef.current.style.outlineOffset = '';
      } catch {}
    }

    selectedImgRef.current = imgEl;
    setSelectedImg(imgEl);

    if (!imgEl) return;

    try {
      imgEl.style.outline = '3px solid #10b981';
      imgEl.style.outlineOffset = '2px';
    } catch {}

    // Determine current width percentage
    let widthVal = 50;
    const wStyle = imgEl.style.width;
    if (wStyle && wStyle.endsWith('%')) {
      const parsed = parseInt(wStyle, 10);
      if (!isNaN(parsed) && parsed > 0) widthVal = parsed;
    } else if (imgEl.getAttribute('width')) {
      const attrW = parseInt(imgEl.getAttribute('width') || '', 10);
      if (!isNaN(attrW) && attrW > 0 && attrW <= 100) widthVal = attrW;
    }
    setImgSize(widthVal);

    // Determine alignment
    const parent = imgEl.parentElement;
    const parentAlign = parent?.style?.textAlign;
    const mLeft = imgEl.style.marginLeft;
    const mRight = imgEl.style.marginRight;

    if (parentAlign === 'center' || (mLeft === 'auto' && mRight === 'auto')) {
      setImgAlign('center');
    } else if (parentAlign === 'right' || (mLeft === 'auto' && (mRight === '0px' || mRight === '0'))) {
      setImgAlign('right');
    } else {
      setImgAlign('left');
    }
  }

  // Sync data to parent without preserving temporary outline styling
  function syncData() {
    const editor = instanceRef.current;
    if (!editor) return;

    isUpdatingFromEditorRef.current = true;

    if (selectedImgRef.current) {
      try {
        selectedImgRef.current.style.outline = 'none';
        selectedImgRef.current.style.outlineOffset = '';
      } catch {}
    }

    const data = editor.getData();

    if (selectedImgRef.current) {
      try {
        selectedImgRef.current.style.outline = '3px solid #10b981';
        selectedImgRef.current.style.outlineOffset = '2px';
      } catch {}
    }

    onChange(data);
    setTimeout(() => {
      isUpdatingFromEditorRef.current = false;
    }, 50);
  }

  function handleSetImageSize(percent: number) {
    setImgSize(percent);
    if (!selectedImgRef.current) return;
    selectedImgRef.current.style.width = `${percent}%`;
    selectedImgRef.current.style.maxWidth = '100%';
    selectedImgRef.current.style.height = 'auto';
    syncData();
  }

  function handleSetImageAlignment(align: 'left' | 'center' | 'right') {
    setImgAlign(align);
    if (!selectedImgRef.current) return;
    const img = selectedImgRef.current;
    const parent = img.parentElement;

    if (align === 'center') {
      img.style.display = 'block';
      img.style.marginLeft = 'auto';
      img.style.marginRight = 'auto';
      if (parent && parent.tagName.toLowerCase() === 'p') {
        parent.style.textAlign = 'center';
      }
    } else if (align === 'left') {
      img.style.display = 'block';
      img.style.marginLeft = '0';
      img.style.marginRight = 'auto';
      if (parent && parent.tagName.toLowerCase() === 'p') {
        parent.style.textAlign = 'left';
      }
    } else if (align === 'right') {
      img.style.display = 'block';
      img.style.marginLeft = 'auto';
      img.style.marginRight = '0';
      if (parent && parent.tagName.toLowerCase() === 'p') {
        parent.style.textAlign = 'right';
      }
    }
    syncData();
  }

  function handleDeleteImage() {
    if (!selectedImgRef.current) return;
    const img = selectedImgRef.current;
    const parent = img.parentElement;
    img.remove();
    if (parent && parent.tagName.toLowerCase() === 'p' && parent.children.length === 0 && !parent.textContent?.trim()) {
      parent.remove();
    }
    selectImage(null);
    syncData();
  }

  function handleCloseTray() {
    selectImage(null);
  }

  // Load CKEditor 4 Full script from CDN once
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (window.CKEDITOR) {
      setLoaded(true);
      return;
    }

    const scriptId = 'ckeditor-full-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://cdn.ckeditor.com/4.22.1/full/ckeditor.js';
      script.async = true;
      document.head.appendChild(script);
    }

    const onLoad = () => setLoaded(true);
    script.addEventListener('load', onLoad);

    return () => {
      script?.removeEventListener('load', onLoad);
    };
  }, []);

  // Initialize CKEditor instance
  useEffect(() => {
    if (!loaded || !window.CKEDITOR || !textareaRef.current) return;

    if (window.CKEDITOR.instances[editorId]) {
      window.CKEDITOR.instances[editorId].destroy(true);
    }

    const editor = window.CKEDITOR.replace(textareaRef.current, {
      height: minHeight,
      versionCheck: false,
      extraAllowedContent: '*[*]{*}(*)',
      removePlugins: 'exportpdf',
      allowedContent: true,
      pasteFilter: null,
      forcePasteAsPlainText: false,
      clipboard_defaultContentType: 'html',
      toolbar: [
        { name: 'document', items: ['Source', '-', 'Preview', 'Templates', 'Maximize', 'ShowBlocks'] },
        { name: 'clipboard', items: ['Cut', 'Copy', 'Paste', 'PasteText', 'PasteFromWord', '-', 'Undo', 'Redo'] },
        { name: 'editing', items: ['Find', 'Replace', '-', 'SelectAll'] },
        '/',
        { name: 'basicstyles', items: ['Bold', 'Italic', 'Underline', 'Strike', 'Subscript', 'Superscript', '-', 'CopyFormatting', 'RemoveFormat'] },
        {
          name: 'paragraph',
          items: [
            'NumberedList',
            'BulletedList',
            '-',
            'Outdent',
            'Indent',
            '-',
            'Blockquote',
            'CreateDiv',
            '-',
            'JustifyLeft',
            'JustifyCenter',
            'JustifyRight',
            'JustifyBlock',
          ],
        },
        { name: 'links', items: ['Link', 'Unlink', 'Anchor'] },
        { name: 'insert', items: ['Image', 'Table', 'HorizontalRule', 'Smiley', 'SpecialChar', 'PageBreak', 'Iframe'] },
        '/',
        { name: 'styles', items: ['Styles', 'Format', 'Font', 'FontSize'] },
        { name: 'colors', items: ['TextColor', 'BGColor'] },
      ],
    });

    instanceRef.current = editor;

    editor.on('instanceReady', () => {
      if (value) {
        editor.setData(value);
      }

      // Inject clean, professional table & image styling into CKEditor iframe head
      const doc = editor.document?.$;
      if (doc && !doc.getElementById('ckeditor-enhanced-table-styles')) {
        const style = doc.createElement('style');
        style.id = 'ckeditor-enhanced-table-styles';
        style.textContent = `
          table {
            width: 100% !important;
            max-width: 100% !important;
            border-collapse: collapse !important;
            margin: 16px 0 !important;
            font-size: 13.5px !important;
            line-height: 1.5 !important;
          }
          table, th, td {
            border: 1px solid #cbd5e1 !important;
          }
          th {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
            font-weight: 700 !important;
            padding: 10px 14px !important;
            text-align: left !important;
          }
          td {
            padding: 9px 12px !important;
            color: #334155 !important;
            vertical-align: middle !important;
          }
          tr:nth-child(even) td {
            background-color: #f8fafc !important;
          }
          img {
            cursor: pointer;
            transition: outline 0.15s ease;
          }
          img:hover {
            outline: 2px dashed #10b981;
            outline-offset: 2px;
          }
        `;
        doc.head.appendChild(style);
      }

      // Attach paste & drop listeners on editor document for automatic image embed
      const editable = editor.editable();
      if (editable) {
        // Detect click on image to open Image Option Tray
        editable.attachListener(editable, 'click', (evt: any) => {
          const target = evt.data.getTarget();
          if (target && target.is('img')) {
            selectImage(target.$ as HTMLImageElement);
          }
        });

        editable.attachListener(editable, 'drop', (evt: any) => {
          const files = evt.data?.$?.dataTransfer?.files;
          if (files && files.length > 0) {
            for (let i = 0; i < files.length; i++) {
              const file = files[i];
              if (file.type.startsWith('image/')) {
                evt.data.preventDefault();
                insertImageFile(file, editor);
              }
            }
          }
        });

        editable.attachListener(editable, 'paste', (evt: any) => {
          const items = evt.data?.$?.clipboardData?.items;
          if (items && items.length > 0) {
            for (let i = 0; i < items.length; i++) {
              const item = items[i];
              if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (file) {
                  evt.data.preventDefault();
                  insertImageFile(file, editor);
                  return;
                }
              }
            }
          }
        });
      }
    });

    // Handle HTML table paste preservation & automatic UI formatting
    editor.on('paste', (evt: any) => {
      let html = evt.data?.dataValue;
      if (typeof html === 'string' && (html.toLowerCase().includes('<table') || html.toLowerCase().includes('<tr'))) {
        // Format table tags to ensure border-collapse, proper width and borders
        html = html.replace(/<table(\s*[^>]*)>/gi, (match: string, attrs: string) => {
          let updated = attrs;
          if (!/border-collapse/i.test(updated)) {
            if (/style="/i.test(updated)) {
              updated = updated.replace(/style="/i, 'style="border-collapse: collapse; width: 100%; ');
            } else {
              updated += ' style="border-collapse: collapse; width: 100%; border: 1px solid #cbd5e1;"';
            }
          }
          if (!/border=/i.test(updated)) {
            updated += ' border="1"';
          }
          return `<table${updated}>`;
        });
        evt.data.dataValue = html;
      }
    });

    editor.on('change', syncData);
    editor.on('blur', syncData);

    return () => {
      if (window.CKEDITOR?.instances[editorId]) {
        try {
          window.CKEDITOR.instances[editorId].destroy(true);
        } catch {
          // ignore
        }
      }
      instanceRef.current = null;
    };
  }, [loaded, editorId, minHeight]);

  // Sync external value changes into CKEditor
  useEffect(() => {
    if (!instanceRef.current) return;
    if (isUpdatingFromEditorRef.current) return;

    const currentData = instanceRef.current.getData();
    if (value !== currentData) {
      instanceRef.current.setData(value || '');
    }
  }, [value]);

  function insertImageFile(file: File, editorInstance?: any) {
    const editor = editorInstance || instanceRef.current;
    if (!editor) return;

    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      const imgId = `ck_img_${Date.now()}`;
      
      // Default to 50% width centered so it does not overwhelm the document
      const imgHtml = `<p style="text-align: center;"><img id="${imgId}" src="${base64}" alt="${file.name.replace(/"/g, '&quot;')}" style="width: 50%; max-width: 100%; height: auto; border-radius: 6px; display: inline-block; margin: 10px auto;" /></p>`;
      
      editor.insertHtml(imgHtml);
      syncData();

      // Immediately select newly inserted image to pop open option tray
      setTimeout(() => {
        const doc = editor.document?.$;
        if (doc) {
          const newImg = doc.getElementById(imgId) as HTMLImageElement | null;
          if (newImg) {
            selectImage(newImg);
            try {
              newImg.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } catch {}
          }
        }
      }, 150);

      setUploadingImage(false);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 2500);
    };
    reader.onerror = () => {
      setUploadingImage(false);
    };
    reader.readAsDataURL(file);
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      insertImageFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  return (
    <div
      className="ckeditor-wrapper"
      style={{
        border: '1px solid var(--border-color, #cbd5e1)',
        borderRadius: '10px',
        overflow: 'hidden',
        background: 'var(--bg-card, #ffffff)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        position: 'relative',
      }}
    >
      {/* CKEditor Top Quick Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: 'var(--bg-app, #f8fafc)',
          borderBottom: '1px solid var(--border-color, #e2e8f0)',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>
            Tip: You can copy &amp; paste tables from any webpage directly.
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileSelected}
          />

          <button
            type="button"
            className="upzet-btn-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage || !loaded}
            style={{
              padding: '8px 18px',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: uploadingImage || !loaded ? 'not-allowed' : 'pointer',
            }}
            title="Upload and insert an image directly into editor"
          >
            {uploadingImage ? (
              <>
                <Loader2 size={16} className="rotating" />
                <span>Uploading Image…</span>
              </>
            ) : uploadSuccess ? (
              <>
                <CheckCircle2 size={16} />
                <span>Image Inserted!</span>
              </>
            ) : (
              <>
                <Plus size={16} strokeWidth={2.4} />
                <span>Add image</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Professional Image Options Tray (Appears whenever an image is uploaded or clicked) */}
      {selectedImg && (
        <div
          className="ckeditor-image-tray"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '10px 16px',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#f8fafc',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '12.5px',
          }}
        >
          {/* Left: Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                background: 'rgba(16, 185, 129, 0.2)',
                color: '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ImageIcon size={15} />
            </div>
            <div>
              <span style={{ fontWeight: 600, fontSize: '13px', display: 'block', color: '#ffffff' }}>
                Image Options Tray
              </span>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Click size or alignment to adjust
              </span>
            </div>
          </div>

          {/* Right Controls: Size Presets, Alignment & Delete */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            {/* 1. Size Presets */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Size:
              </span>
              <div
                style={{
                  display: 'inline-flex',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '6px',
                  padding: '2px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                {[
                  { label: '25% (Small)', value: 25 },
                  { label: '50% (Medium)', value: 50 },
                  { label: '75% (Large)', value: 75 },
                  { label: '100% (Full)', value: 100 },
                ].map(preset => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handleSetImageSize(preset.value)}
                    style={{
                      background: imgSize === preset.value ? '#10b981' : 'transparent',
                      color: imgSize === preset.value ? '#ffffff' : '#cbd5e1',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 10px',
                      fontSize: '11.5px',
                      fontWeight: imgSize === preset.value ? 700 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Slider for fine tuning */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '4px' }}>
                <Sliders size={13} style={{ color: '#94a3b8' }} />
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={imgSize}
                  onChange={e => handleSetImageSize(Number(e.target.value))}
                  style={{
                    width: '70px',
                    accentColor: '#10b981',
                    cursor: 'pointer',
                  }}
                  title={`Fine-tune width: ${imgSize}%`}
                />
                <span style={{ fontSize: '11px', color: '#10b981', fontFamily: 'monospace', fontWeight: 600, minWidth: '32px' }}>
                  {imgSize}%
                </span>
              </div>
            </div>

            {/* 2. Alignment Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Align:
              </span>
              <div
                style={{
                  display: 'inline-flex',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '6px',
                  padding: '2px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleSetImageAlignment('left')}
                  title="Align Left"
                  style={{
                    background: imgAlign === 'left' ? '#10b981' : 'transparent',
                    color: imgAlign === 'left' ? '#ffffff' : '#cbd5e1',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11.5px',
                    fontWeight: imgAlign === 'left' ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <AlignLeft size={13} />
                  <span>Left</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetImageAlignment('center')}
                  title="Align Center"
                  style={{
                    background: imgAlign === 'center' ? '#10b981' : 'transparent',
                    color: imgAlign === 'center' ? '#ffffff' : '#cbd5e1',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11.5px',
                    fontWeight: imgAlign === 'center' ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <AlignCenter size={13} />
                  <span>Center</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetImageAlignment('right')}
                  title="Align Right"
                  style={{
                    background: imgAlign === 'right' ? '#10b981' : 'transparent',
                    color: imgAlign === 'right' ? '#ffffff' : '#cbd5e1',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11.5px',
                    fontWeight: imgAlign === 'right' ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <AlignRight size={13} />
                  <span>Right</span>
                </button>
              </div>
            </div>

            {/* 3. Delete & Close Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderLeft: '1px solid rgba(255, 255, 255, 0.15)', paddingLeft: '12px' }}>
              <button
                type="button"
                onClick={handleDeleteImage}
                title="Delete selected image"
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  borderRadius: '6px',
                  padding: '5px 9px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                }}
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>

              <button
                type="button"
                onClick={handleCloseTray}
                title="Done &amp; Close Tray"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#e2e8f0',
                  borderRadius: '6px',
                  padding: '5px 7px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11.5px',
                }}
              >
                <X size={14} />
                <span>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Container / Loading state */}
      {!loaded ? (
        <div
          style={{
            minHeight: `${minHeight}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px',
            background: '#fafafa',
            gap: '10px',
          }}
        >
          <Loader2 size={26} className="rotating text-muted" style={{ color: 'var(--primary-teal, #0d9488)' }} />
          <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 500 }}>
            Initializing CKEditor with all options…
          </span>
        </div>
      ) : null}

      <div style={{ display: loaded ? 'block' : 'none' }}>
        <textarea
          id={editorId}
          ref={textareaRef}
          defaultValue={value}
          placeholder={placeholder}
          style={{ width: '100%', visibility: 'hidden' }}
        />
      </div>
    </div>
  );
}
