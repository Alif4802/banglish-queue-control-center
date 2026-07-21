import React from "react";

export interface HeroBannerProps {
  isCollapsed: boolean;
  onDismiss: () => void;
  onExpand: () => void;
}

export declare const HeroBanner: React.FC<HeroBannerProps>;
export default HeroBanner;
