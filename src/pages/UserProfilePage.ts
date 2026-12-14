import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class UserProfilePage extends BasePage {
  private get profileAvatar() {
    return this.page.locator('.profile-section div[style*="width: 80px"][style*="height: 80px"]');
  }

  async navigateToEditProfile(): Promise<void> {
    const editProfileButton = this.page.getByRole('button', { name: /Edit Profile/i });
    await expect(editProfileButton).toBeVisible();
    await this.basePageClickElement(editProfileButton);
  }

  async uploadProfilePicture(filePath: string): Promise<void> {
    await this.page.locator('#profilePicture').setInputFiles(filePath);
  }

  async saveProfileChanges(): Promise<void> {
    // Accept the native alert while the Save click is in progress.
    const dialogPromise = this.page.waitForEvent('dialog');
    const clickPromise = this.basePageClickElement(
      this.page.getByRole('button', { name: /Save Changes/i })
    );
    const dialog = await dialogPromise;
    const message = dialog.message();
    await dialog.accept();
    await clickPromise;
    expect(message).toBe('Profile updated successfully!');
  }

  async getProfilePictureUrl(): Promise<string> {
    await expect(this.profileAvatar).toBeVisible();
    return this.profileAvatar.evaluate(
      element => getComputedStyle(element).backgroundImage
    );
  }

  async verifyProfilePictureUpdated(): Promise<void> {
    const backgroundImage = await this.getProfilePictureUrl();
    expect(backgroundImage).toContain('/APIDEV/uploads/profile-images/');
  }
}
