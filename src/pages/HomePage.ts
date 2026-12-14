import { Locator, expect} from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {

    get verifyHomePageHeading(): Locator {
        return this.page.getByRole('heading', { name: /Welcome\s*back/i }); //Restore working regex
    }

    async verifyHomePageIsDisplayed() {
        await this.basePageVerifyElementIsVisible(this.verifyHomePageHeading);    
    }

   async navigateToUserProfilePage(): Promise<void> {

    // Click Menu
    await this.basePageClickElement(
        this.page.locator('xpath=//button//span[text() = "Menu"]')
    );

    // Click My Profile
    await this.basePageClickElement(
        this.page.locator('xpath=//span[contains(.,"My Profile")]')
    );

    // Verify navigation to profile page
    await expect(this.page).toHaveURL(/#profile/);
}
   

    

}
