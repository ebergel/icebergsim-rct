import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Advanced } from "./Advanced";

const field = <input aria-label="hidden field" type="number" />;

it("opens by itself when a field inside has an error, so the message is not hidden", () => {
  const { rerender, container } = render(<Advanced hasError={false}>{field}</Advanced>);
  expect(container.querySelector("details")).not.toHaveAttribute("open");
  rerender(<Advanced hasError>{field}</Advanced>);
  expect(container.querySelector("details")).toHaveAttribute("open");
});

it("opens when the browser itself rejects a value inside", () => {
  const { container } = render(<Advanced hasError={false}>{field}</Advanced>);
  fireEvent.invalid(screen.getByLabelText("hidden field"));
  expect(container.querySelector("details")).toHaveAttribute("open");
});
