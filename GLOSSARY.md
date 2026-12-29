# derailleur

One design language for several apps, installed through a registry.

## Language

### Delivery

**Item**:
Anything the registry can install: a **component**, a **block**, the **theme**,
a font or a helper.

**Component**:
A single control or display element, such as a button, a table or the **level
mark**.
_Avoid_: widget

**Block**:
A composed piece of layout made of **components**, such as the app header or the
filter bar.
_Avoid_: layout component

**Theme**:
The installable set of colors, type, spacing, radius and motion.
_Avoid_: theme for light or dark (that is the **color mode**)

### Look

**Color mode**:
Light or dark, chosen by the reader or taken from the system.
_Avoid_: theme

**Primary**:
The one brand color, teal, which marks actions and links.
_Avoid_: accent, brand color

**Accent**:
The quiet hover fill, named as shadcn names it.
_Avoid_: accent for the teal

**Level mark**:
A mark for one of four ordered steps, shown by shape, size, color and a text
name. The app always passes the name, and level 0 means either none or unknown.
_Avoid_: severity mark, severity

### Pages

**Portfolio page**:
A centered page for reading, with one large title and roomy sections.
_Avoid_: register

**App screen**:
A full-width, dense working view with filters and panels.
_Avoid_: product screen, register
