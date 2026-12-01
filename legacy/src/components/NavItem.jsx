import { NavLink } from "react-router-dom";

export function NavItem({ to, children }) {
  const baseClasses =
    "relative pb-1 font-medium transition-colors duration-300 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-full after:bg-[#7950f2] after:origin-left after:transition-transform after:duration-300";

  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `${baseClasses} ${
          isActive
            ? "text-[#7950f2] after:scale-x-100"
            : "text-white hover:text-[#7950f2] after:scale-x-0 hover:after:scale-x-100"
        }`
      }
    >
      {children}
    </NavLink>
  );
}
