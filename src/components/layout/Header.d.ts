import React from "react";

export interface HeaderProps {
  isHeroCollapsed: boolean;
  onToggleHero: () => void;
}

export declare const Header: React.FC<HeaderProps>;
export default Header;
