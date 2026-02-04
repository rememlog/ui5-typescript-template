import Controller from "sap/ui/core/mvc/Controller";
import UIComponent from "sap/ui/core/UIComponent";

/**
 * @namespace sap.typescript.cf.portal.controller
 */
export default class Main extends Controller {

    public onInit(): void {
        console.log("Main");
    }

    /**
     * 전표 생성 화면으로 네비게이션
     */
    public onNavToVoucherCreate(): void {
        const oRouter = UIComponent.getRouterFor(this);
        oRouter.navTo("voucherCreate");
    }
}
