import { readFileSync, readdirSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { LevelMark } from "@/components/ui/level-mark";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";

it("table cells keep words whole, so a wide table scrolls instead", () => {
  render(
    <Table label="Rides">
      <TableBody>
        <TableRow>
          <TableCell>Lake loop</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  const classes = screen.getByRole("cell").className.split(" ");
  expect(classes).toContain("wrap-break-word");
  expect(classes).not.toContain("wrap-anywhere");
});

// Windows High Contrast drops backgrounds and box shadows; outlines and borders stay.
it.each([0, 1, 2, 3])("level %i is outlined, not drawn with a shadow", (level) => {
  const { container } = render(<LevelMark level={level} label="Level" />);
  const classes = container.querySelector("[data-shape]")!.className.split(" ");
  expect(classes).toContain("outline-1");
  expect(classes).not.toContain("ring-1");
});

it("switch thumb has a border that shows without its background", () => {
  render(<Switch aria-label="Live" />);
  const thumb = screen.getByRole("switch").firstElementChild!;
  expect(thumb.getAttribute("class")!.split(" ")).toContain("border-transparent");
});

it("files adapted from shadcn/ui carry its copyright notice", () => {
  const adapted = readdirSync("registry/ui")
    .map((name) => readFileSync(`registry/ui/${name}`, "utf8"))
    .filter((source) => source.includes("Adapted from shadcn/ui"));
  expect(adapted.length).toBeGreaterThan(0);
  for (const source of adapted) expect(source).toContain("Copyright (c) 2023 shadcn");
});
