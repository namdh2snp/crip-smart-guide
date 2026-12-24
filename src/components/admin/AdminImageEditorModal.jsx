import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  FlipHorizontal2,
  Check,
  Move,
  RefreshCw,
} from 'lucide-react';

/**
 * Interactive Canvas Image & Icon Editor Modal for Admin CMS.
 * Supports:
 * - Drag-to-pan focal positioning
 * - Zoom (1.0x – 3.0x)
 * - Rotate (-90° / +90°) and Horizontal Flip
 * - Circular (1:1) mask for custom POI map icons OR 16:9 landscape frame for real location photos
 * - Outputs a clean compressed JPEG/PNG Data URL ready for Supabase Realtime sync.
 */
export default function AdminImageEditorModal({
  isOpen,
  imageSrc,
  mode = 'photo', // 'icon' (1:1 circle, 160x160) | 'photo' (16:9, 860x484)
  title = 'Chỉnh sửa hình ảnh trực tiếp',
  onCancel,
  onApply,
}) {
  const isIcon = mode === 'icon';
  const [imgObj, setImgObj] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 });
  const previewCanvasRef = useRef(null);

  const previewW = isIcon ? 240 : 400;
  const previewH = isIcon ? 240 : 225;

  // Load image whenever modal opens with a new source
  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setLoadError('');
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setOffset({ x: 0, y: 0 });

    const img = new Image();
    if (/^https?:\/\//i.test(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => setImgObj(img);
    img.onerror = () => {
      setImgObj(null);
      setLoadError(
        'Không thể tải ảnh để cắt sửa (có thể do nguồn ảnh ngoài chặn CORS). Hãy tải ảnh trực tiếp từ máy tính/điện thoại để chỉnh sửa.'
      );
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  const drawToCanvas = useCallback(
    (canvas, outW, outH, scaleFactor = 1) => {
      if (!canvas || !imgObj) return;
      const ctx = canvas.getContext('2d');
      canvas.width = outW;
      canvas.height = outH;

      ctx.clearRect(0, 0, outW, outH);
      ctx.fillStyle = isIcon ? '#ffffff' : '#0f172a';
      ctx.fillRect(0, 0, outW, outH);

      const rad = (rotation * Math.PI) / 180;
      const isQuarterTurn = Math.abs(rotation % 180) === 90;
      const effW = isQuarterTurn ? imgObj.height : imgObj.width;
      const effH = isQuarterTurn ? imgObj.width : imgObj.height;

      // Cover scale so the frame is always filled cleanly at zoom = 1
      const coverScale = Math.max(outW / effW, outH / effH);
      const finalScale = coverScale * zoom;

      ctx.save();
      ctx.translate(outW / 2 + offset.x * scaleFactor, outH / 2 + offset.y * scaleFactor);
      ctx.rotate(rad);
      ctx.scale(flipH ? -finalScale : finalScale, finalScale);
      ctx.drawImage(imgObj, -imgObj.width / 2, -imgObj.height / 2);
      ctx.restore();
    },
    [imgObj, zoom, rotation, flipH, offset, isIcon]
  );

  // Redraw preview canvas whenever transforms change
  useEffect(() => {
    if (!isOpen || !imgObj || !previewCanvasRef.current) return;
    drawToCanvas(previewCanvasRef.current, previewW, previewH, 1);
  }, [isOpen, imgObj, drawToCanvas, previewW, previewH]);

  const handlePointerDown = (e) => {
    if (!imgObj) return;
    e.preventDefault();
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: Math.max(-220, Math.min(220, dragStartRef.current.origX + dx)),
      y: Math.max(-220, Math.min(220, dragStartRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirm = () => {
    if (!imgObj) return;
    const outW = isIcon ? 160 : 860;
    const outH = isIcon ? 160 : 484;
    const scaleFactor = outW / previewW;

    const exportCanvas = document.createElement('canvas');
    drawToCanvas(exportCanvas, outW, outH, scaleFactor);

    try {
      const dataUrl = exportCanvas.toDataURL('image/jpeg', isIcon ? 0.86 : 0.78);
      onApply(dataUrl);
    } catch {
      setLoadError(
        'Trình duyệt chặn xuất ảnh từ đường dẫn ngoài (CORS). Vui lòng tải tệp ảnh từ thiết bị để chỉnh sửa.'
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fadeIn overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-navy text-white px-4 py-3.5 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wide">{title}</h3>
            <p className="text-[11px] text-teal-light font-medium">
              Kéo ảnh để căn khung • Thu phóng • Xoay / Lật trực tiếp
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full bg-white/15 hover:bg-sos text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {loadError ? (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold leading-relaxed">
              {loadError}
            </div>
          ) : (
            <>
              {/* Interactive Canvas Viewport */}
              <div className="flex flex-col items-center space-y-2">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className={`relative overflow-hidden border-4 border-teal shadow-lg bg-slate-900 select-none touch-none ${
                    dragging ? 'cursor-grabbing' : 'cursor-grab'
                  } ${isIcon ? 'rounded-full w-[240px] h-[240px]' : 'rounded-2xl w-full max-w-[400px] aspect-video'}`}
                >
                  <canvas
                    ref={previewCanvasRef}
                    className="w-full h-full block pointer-events-none"
                  />
                  {/* Subtle Center Guide Crosshair */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30">
                    <div className="w-full h-px bg-white/60" />
                  </div>
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30">
                    <div className="h-full w-px bg-white/60" />
                  </div>
                </div>
                <span className="text-[11px] text-slate-500 font-semibold flex items-center space-x-1">
                  <Move className="w-3.5 h-3.5 text-teal" />
                  <span>
                    {isIcon
                      ? 'Khung cắt tròn 1:1 hiển thị làm Icon trên sơ đồ cảng'
                      : 'Khung cắt 16:9 hiển thị làm Ảnh thực tế cho hành khách'}
                  </span>
                </span>
              </div>

              {/* Zoom Slider */}
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-navy">
                  <span className="flex items-center space-x-1">
                    <ZoomIn className="w-4 h-4 text-teal" />
                    <span>Thu phóng (Zoom)</span>
                  </span>
                  <span className="font-mono text-teal-dark">{Math.round(zoom * 100)}%</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-navy"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-teal cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-navy"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Transform Buttons */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  className="bg-slate-100 hover:bg-slate-200 text-navy font-bold text-xs py-2 px-2 rounded-xl flex items-center justify-center space-x-1"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-teal" />
                  <span>Xoay trái</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="bg-slate-100 hover:bg-slate-200 text-navy font-bold text-xs py-2 px-2 rounded-xl flex items-center justify-center space-x-1"
                >
                  <RotateCw className="w-3.5 h-3.5 text-teal" />
                  <span>Xoay phải</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  className={`font-bold text-xs py-2 px-2 rounded-xl flex items-center justify-center space-x-1 border ${
                    flipH
                      ? 'bg-teal text-white border-teal'
                      : 'bg-slate-100 hover:bg-slate-200 text-navy border-transparent'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>Lật ngang</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2 px-2 rounded-xl flex items-center justify-center space-x-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Đặt lại</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!imgObj}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl bg-navy hover:bg-navy-light disabled:opacity-50 text-white font-black text-xs flex items-center space-x-1.5 shadow"
          >
            <Check className="w-4 h-4 text-teal-light" />
            <span>Áp dụng ảnh đã chỉnh sửa</span>
          </button>
        </div>
      </div>
    </div>
  );
}
