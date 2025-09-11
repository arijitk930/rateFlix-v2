import React, { useState } from "react";
import { Logo } from "./Logo";
import { Search } from "./Search";
import { NavItem } from "./NavItem";
import { HiBars3, HiXMark, HiMagnifyingGlass } from "react-icons/hi2";

export function NavBar() {
  const [open, setOpen] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  return (
    <nav className="bg-[#1a1a1a] text-white">
      <div className="px-4 md:px-8 py-3 flex items-center justify-between">
        {/* Left: Logo */}
        <div className="flex items-center gap-4">
          <Logo />
        </div>

        <div className="hidden md:flex gap-6">
          <NavItem to="/">Home</NavItem>
          <NavItem to="/browse">Browse</NavItem>
          <NavItem to="/watchlist">Watchlist</NavItem>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Desktop search */}
          <div className="hidden md:block">
            <Search />
          </div>
          {/* Mobile search icon */}
          <button
            className="md:hidden p-2 rounded hover:bg-black/20 cursor-pointer"
            aria-label={showMobileSearch ? "Hide search" : "Show search"}
            onClick={() => setShowMobileSearch((v) => !v)}
          >
            <HiMagnifyingGlass size={22} />
          </button>
          {/* Hamburger at right on mobile */}
          <button
            className="md:hidden p-2 rounded hover:bg-black/20 cursor-pointer"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <HiXMark size={24} /> : <HiBars3 size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile search panel */}
      <div
        className={`${
          showMobileSearch ? "block" : "hidden"
        } md:hidden border-t border-gray-800 px-4 pb-3`}
      >
        <div className="py-3">
          <Search />
        </div>
      </div>

      {/* Mobile nav panel */}
      <div
        className={`${
          open ? "block" : "hidden"
        } md:hidden border-t border-gray-800 px-4 pb-4`}
      >
        <div className="flex flex-col gap-2 py-3 text-base">
          <NavItem to="/" onClick={() => setOpen(false)}>
            Home
          </NavItem>
          <NavItem to="/browse" onClick={() => setOpen(false)}>
            Browse
          </NavItem>
          <NavItem to="/watchlist" onClick={() => setOpen(false)}>
            Watchlist
          </NavItem>
          <NavItem to="/profile" onClick={() => setOpen(false)}>
            Profile
          </NavItem>
        </div>
      </div>
    </nav>
  );
}
