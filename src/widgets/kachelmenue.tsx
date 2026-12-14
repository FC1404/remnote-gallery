import React, { useEffect, useRef, useState } from 'react';
import { AppEvents, renderWidget, usePlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { CardActions, MenuItem } from '../cardActions';

import type { PreviewSize } from '../HoverPreview';
import { SettingsInfo, SettingsPanel } from '../SettingsPanel';

function FloatingMenu() {
  const [settings, setSettings] = useState<SettingsInfo>();
  const plugin = usePlugin();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [width, setWidth] = useState<number>();
  const panel = useRef<HTMLDivElement>(null);
  const widgetId = useRef('');
  const choose = (action?: string, size?: PreviewSize | null) => {
    const id = widgetId.current;
    if (id) void plugin.messaging.broadcast({ type: 'gallery-menu-select', id, action, size });
  };
  useEffect(() => {
    let active = true;
    let retry = 0;
    const receive = ({ message }: any) => {
      if (!widgetId.current || message?.id !== widgetId.current) return;
      if (message.type !== 'gallery-menu-items' && message.type !== 'gallery-menu-width') return;
      if (Number.isFinite(message.width) && message.width > 0) setWidth(message.width);
      if (message.type === 'gallery-menu-width') return;
      window.clearInterval(retry);
      setSettings(message.settings);
      setItems(message.items);
      void plugin.messaging.broadcast({ type: 'gallery-menu-visible', id: widgetId.current });
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); choose(); }
    };
    plugin.event.addListener(AppEvents.MessageBroadcast, undefined, receive);
    document.addEventListener('keydown', key);
    void plugin.widget.getWidgetContext<WidgetLocation.FloatingWidget>().then(ctx => {
      if (!active) return;
      widgetId.current = ctx.floatingWidgetId;
      const ready = () => void plugin.messaging.broadcast({type:'gallery-menu-ready', id:ctx.floatingWidgetId});
      retry = window.setInterval(ready, 250);
      ready();
    });
    return () => {
      active = false;
      window.clearInterval(retry);
      plugin.event.removeListener(AppEvents.MessageBroadcast, undefined, receive);
      document.removeEventListener('keydown', key);
    };
  }, [plugin]);
  useEffect(() => {
    if (items.length || settings) panel.current?.focus({preventScroll:true});
  }, [items, settings]);
  if (settings) return <div className="floating-settings" style={{width}} tabIndex={-1} ref={panel}>
    <SettingsPanel info={settings} select={choose} />
  </div>;
  if (!items.length) return null;
  return <div className="menu floating-card-menu" style={{width}} tabIndex={-1} ref={panel}>
    <CardActions items={items} select={choose} />
  </div>;
}
renderWidget(FloatingMenu);
