import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export function FloatingDockMenu({
  tabs,
  activeTab,
  onSelectTab,
  onKeyDown,
  idPrefix,
  ariaLabel,
  tabRefs,
}) {
  const containerRef = useRef(null);
  const localRefs = useRef({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const setTabRef = useCallback(
    (tabId, el) => {
      localRefs.current[tabId] = el;
      if (tabRefs?.current) {
        tabRefs.current[tabId] = el;
      }
    },
    [tabRefs]
  );

  const measureIndicator = useCallback(() => {
    const activeEl = localRefs.current[activeTab];
    const containerEl = containerRef.current;
    if (!activeEl || !containerEl) return;
    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, tabs]);

  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return undefined;

    const activeEl = localRefs.current[activeTab];
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }

    const handleResize = () => measureIndicator();
    window.addEventListener('resize', handleResize);

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(containerEl);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (ro) ro.disconnect();
    };
  }, [activeTab, measureIndicator]);

  return (
    <div className="liquid-dock-wrapper">
      <div className="liquid-dock-outer">
        <div
          ref={containerRef}
          role="tablist"
          aria-label={ariaLabel}
          className="liquid-dock-track"
        >
          <span
            aria-hidden="true"
            className={`liquid-dock-indicator ${indicator.ready ? 'is-ready' : ''}`}
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
          />

          {tabs.map((tab, idx) => {
            const TabIcon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => setTabRef(tab.id, el)}
                type="button"
                role="tab"
                id={`${idPrefix}-${tab.id}`}
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectTab(tab.id, false)}
                onKeyDown={(e) => onKeyDown?.(e, idx)}
                className="liquid-dock-item"
              >
                <TabIcon className="liquid-dock-icon" aria-hidden="true" />
                <span className="liquid-dock-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
