import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { AdminSystemSection } from "../AdminSystemSection";

beforeEach(() => {
  localStorage.setItem("ecoride-locale", "fr");
});

function renderSection(onTriggerDeploy = vi.fn()) {
  render(
    <I18nProvider>
      <AdminSystemSection
        health={undefined}
        healthPending={false}
        triggerDeployPending={false}
        onTriggerDeploy={onTriggerDeploy}
      />
    </I18nProvider>,
  );
  return onTriggerDeploy;
}

describe("AdminSystemSection deploy (F36)", () => {
  it("asks for confirmation before redeploying", () => {
    const deploy = renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Déployer" }));
    expect(deploy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Redéployer la production ?" })).toBeTruthy();
  });

  it("deploys only once confirmed", () => {
    const deploy = renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Déployer" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(dialog.querySelectorAll("button")[1]!);
    expect(deploy).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("cancelling leaves production alone", () => {
    const deploy = renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Déployer" }));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(deploy).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("AdminSystemSection copy (F19)", () => {
  it("labels the health figures in French", () => {
    render(
      <I18nProvider>
        <AdminSystemSection
          health={{ version: "1.0.0", uptime: 3600, dbConnected: true, dbSizeMb: 12.5 } as never}
          healthPending={false}
          triggerDeployPending={false}
          onTriggerDeploy={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByText("En ligne depuis")).toBeTruthy();
    expect(screen.getByText("Taille de la base")).toBeTruthy();
    expect(screen.getByText("12,5 Mo")).toBeTruthy();
    expect(screen.queryByText("Uptime")).toBeNull();
  });
});
