import { expect, type Page } from "@playwright/test";
import { newE2eEmail } from "./db";

export const PASSWORD = "e2e-password-123";

// Ticking the box opens the documents; "I agree" only enables once the text
// has been scrolled to the end, like a real reader would
export async function acceptTerms(page: Page) {
	await page.getByRole("checkbox").click();

	const dialog = page.getByRole("dialog");

	await expect(dialog).toBeVisible();
	await dialog
		.getByRole("region", { name: "Terms of Service and Privacy Policy" })
		.evaluate((element) => {
			element.scrollTop = element.scrollHeight;
		});
	await dialog.getByRole("button", { name: "I agree" }).click();
	await expect(dialog).toBeHidden();
}

export async function signUp(page: Page, name = "E2E User") {
	const email = newE2eEmail();

	await page.goto("/sign-up");
	await page.getByLabel("Name").fill(name);
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Password").fill(PASSWORD);
	await acceptTerms(page);
	await page.getByRole("button", { name: "Create account" }).click();

	await expect(page).toHaveURL(/\/dashboard/);

	return { email, name };
}

export async function signOut(page: Page) {
	await page.getByRole("button", { name: "Sign out" }).click();
	await expect(page).toHaveURL(/\/sign-in/);
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
	await page.goto("/sign-in");
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Password").fill(password);
	await page.getByRole("button", { name: "Sign in" }).click();

	await expect(page).toHaveURL(/\/dashboard/);
}
