import React, { useEffect, useState } from 'react';
import { AppEvents, renderWidget, usePlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { readCover } from '../documentCover';
import { DocumentImage } from '../DocumentImage';
import { PreviewImage, PreviewSize } from '../HoverPreview';
import type { Cover } from '../Gallery';

function FloatingPreview() {
  const plugin = usePlugin();
  const [image, setImage] = useState<{ cover: Cover; size: PreviewSize }>();
  useEffect(() => {
    document.body.classList.add('hover-widget');
    let active = true;
    let received = false;
    let retry = 0;
    let id: string | undefined;
    const send = (type: string) => plugin.messaging.broadcast({ type, id });
    const close = () => { if (active && id) void send('gallery-preview-dismiss'); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    const receive = async ({ message }: any) => {
      if (!active || !id || received || message?.type !== 'gallery-preview-card' || message.id !== id) return;
      received = true;
      window.clearInterval(retry);
      try {
        const card = await plugin.rem.findOne(message.cardId);
        const cover = card && await readCover(plugin, card);
        if (!active) return;
        if (!cover?.src) return close();
        setImage({ cover: { ...cover, mode: 'contain' }, size: { width: message.width, height: message.height } });
        await send('gallery-preview-visible');
      } catch { close(); }
    };
    plugin.event.addListener(AppEvents.MessageBroadcast, undefined, receive);
    document.addEventListener('keydown', key);
    void plugin.widget.getWidgetContext<WidgetLocation.FloatingWidget>().then(ctx => {
      if (!active) return;
      id = ctx.floatingWidgetId;
      const ready = () => void send('gallery-preview-ready');
      retry = window.setInterval(ready, 250);
      ready();
    });
    return () => {
      active = false;
      window.clearInterval(retry);
      document.removeEventListener('keydown', key);
      plugin.event.removeListener(AppEvents.MessageBroadcast, undefined, receive);
    };
  }, [plugin]);
  if (!image) return null;
  return <div className="hover-stage">
    <PreviewImage size={image.size}>
      <DocumentImage cover={image.cover} overlayOpen={false} rounded />
    </PreviewImage>
  </div>;
}
renderWidget(FloatingPreview);
