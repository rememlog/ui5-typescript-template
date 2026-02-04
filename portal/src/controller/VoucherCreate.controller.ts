import Controller from "sap/ui/core/mvc/Controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import Table from "sap/m/Table";
import UIComponent from "sap/ui/core/UIComponent";

/**
 * ABAP 전표 생성 (FI Document Posting) Controller
 * BAPI_ACC_DOCUMENT_POST 호출을 위한 프론트엔드 로직
 * @namespace sap.typescript.cf.portal.controller
 */

interface IDocumentHeader {
    companyCode: string;
    docType: string;
    postingDate: string;
    docDate: string;
    currency: string;
    refDocNo: string;
    headerText: string;
    reversalReason: string;
}

interface ILineItem {
    itemNo: number;
    postingKey: string;
    glAccount: string;
    amount: string;
    taxCode: string;
    costCenter: string;
    profitCenter: string;
    itemText: string;
}

interface ISummary {
    debitTotal: string;
    creditTotal: string;
    balance: string;
}

interface IConfig {
    odataPath: string;
}

export default class VoucherCreate extends Controller {

    public onInit(): void {
        // 전표 헤더 모델
        const oHeaderModel = new JSONModel(this._getInitialHeader());
        this.getView()!.setModel(oHeaderModel, "header");

        // 개별항목 모델 (초기 2개 라인)
        const oItemsModel = new JSONModel(this._getInitialItems());
        this.getView()!.setModel(oItemsModel, "items");

        // 합계 모델
        const oSummaryModel = new JSONModel(this._getInitialSummary());
        this.getView()!.setModel(oSummaryModel, "summary");

        // 설정 모델
        const oConfigModel = new JSONModel({
            odataPath: "/sap/opu/odata/sap/ZAPI_JOURNAL_ENTRY_SRV"
        } as IConfig);
        this.getView()!.setModel(oConfigModel, "config");
    }

    /**
     * 뒤로 가기 네비게이션
     */
    public onNavBack(): void {
        const oRouter = UIComponent.getRouterFor(this);
        oRouter.navTo("main");
    }

    /**
     * 항목 추가
     */
    public onAddLineItem(): void {
        const oModel = this.getView()!.getModel("items") as JSONModel;
        const aItems: ILineItem[] = oModel.getData();
        const iNextNo = aItems.length > 0 ? aItems[aItems.length - 1].itemNo + 1 : 1;

        aItems.push({
            itemNo: iNextNo,
            postingKey: "40",
            glAccount: "",
            amount: "",
            taxCode: "",
            costCenter: "",
            profitCenter: "",
            itemText: ""
        });

        oModel.setData(aItems);
        this._updateSummary();
    }

    /**
     * 선택된 항목 삭제
     */
    public onDeleteLineItem(): void {
        const oTable = this.byId("lineItemsTable") as Table;
        const aSelectedItems = oTable.getSelectedItems();

        if (aSelectedItems.length === 0) {
            MessageToast.show("삭제할 항목을 선택하세요.");
            return;
        }

        const oModel = this.getView()!.getModel("items") as JSONModel;
        const aItems: ILineItem[] = oModel.getData();

        // 선택된 항목의 인덱스를 역순으로 삭제
        const aIndices: number[] = [];
        aSelectedItems.forEach((oItem) => {
            const sPath = oItem.getBindingContextPath();
            const iIndex = parseInt(sPath.replace("/", ""), 10);
            aIndices.push(iIndex);
        });

        aIndices.sort((a, b) => b - a);
        aIndices.forEach((iIndex) => {
            aItems.splice(iIndex, 1);
        });

        // 항목번호 재정렬
        aItems.forEach((item, index) => {
            item.itemNo = index + 1;
        });

        oModel.setData(aItems);
        oTable.removeSelections(true);
        this._updateSummary();
    }

    /**
     * 전표 전기 (Post Document)
     * BAPI_ACC_DOCUMENT_POST 호출 시뮬레이션
     */
    public onPost(): void {
        // 유효성 검증
        const sError = this._validateDocument();
        if (sError) {
            MessageBox.error(sError);
            return;
        }

        const oHeaderModel = this.getView()!.getModel("header") as JSONModel;
        const oItemsModel = this.getView()!.getModel("items") as JSONModel;
        const oHeader: IDocumentHeader = oHeaderModel.getData();
        const aItems: ILineItem[] = oItemsModel.getData();

        // BAPI_ACC_DOCUMENT_POST 파라미터 구성
        const oBapiParams = this._buildBapiParams(oHeader, aItems);

        MessageBox.confirm(
            `회사코드 ${oHeader.companyCode}에 전표를 전기하시겠습니까?\n` +
            `전표유형: ${oHeader.docType}\n` +
            `전기일: ${oHeader.postingDate}\n` +
            `항목 수: ${aItems.length}건`,
            {
                title: "전표 전기 확인",
                onClose: (sAction: string) => {
                    if (sAction === "OK") {
                        this._executePost(oBapiParams);
                    }
                }
            }
        );
    }

    /**
     * 초기화
     */
    public onClear(): void {
        MessageBox.confirm("입력한 데이터를 모두 초기화하시겠습니까?", {
            title: "초기화 확인",
            onClose: (sAction: string) => {
                if (sAction === "OK") {
                    (this.getView()!.getModel("header") as JSONModel).setData(this._getInitialHeader());
                    (this.getView()!.getModel("items") as JSONModel).setData(this._getInitialItems());
                    this._updateSummary();
                    MessageToast.show("초기화되었습니다.");
                }
            }
        });
    }

    // ============================================================
    // Private Methods
    // ============================================================

    private _getInitialHeader(): IDocumentHeader {
        const today = new Date();
        const sToday = today.getFullYear().toString() +
            String(today.getMonth() + 1).padStart(2, "0") +
            String(today.getDate()).padStart(2, "0");

        return {
            companyCode: "",
            docType: "SA",
            postingDate: sToday,
            docDate: sToday,
            currency: "KRW",
            refDocNo: "",
            headerText: "",
            reversalReason: ""
        };
    }

    private _getInitialItems(): ILineItem[] {
        return [
            { itemNo: 1, postingKey: "40", glAccount: "", amount: "", taxCode: "", costCenter: "", profitCenter: "", itemText: "" },
            { itemNo: 2, postingKey: "50", glAccount: "", amount: "", taxCode: "", costCenter: "", profitCenter: "", itemText: "" }
        ];
    }

    private _getInitialSummary(): ISummary {
        return {
            debitTotal: "0",
            creditTotal: "0",
            balance: "0"
        };
    }

    /**
     * 차/대변 합계 업데이트
     */
    private _updateSummary(): void {
        const oItemsModel = this.getView()!.getModel("items") as JSONModel;
        const aItems: ILineItem[] = oItemsModel.getData();
        const oSummaryModel = this.getView()!.getModel("summary") as JSONModel;

        let fDebitTotal = 0;
        let fCreditTotal = 0;

        aItems.forEach((item) => {
            const fAmount = parseFloat(item.amount) || 0;
            if (item.postingKey === "40") {
                fDebitTotal += fAmount;
            } else if (item.postingKey === "50") {
                fCreditTotal += fAmount;
            }
        });

        oSummaryModel.setData({
            debitTotal: fDebitTotal.toFixed(2),
            creditTotal: fCreditTotal.toFixed(2),
            balance: (fDebitTotal - fCreditTotal).toFixed(2)
        } as ISummary);
    }

    /**
     * 전표 유효성 검증
     */
    private _validateDocument(): string {
        const oHeader: IDocumentHeader = (this.getView()!.getModel("header") as JSONModel).getData();
        const aItems: ILineItem[] = (this.getView()!.getModel("items") as JSONModel).getData();

        // 헤더 필수값 체크
        if (!oHeader.companyCode) {
            return "회사코드(BUKRS)를 입력하세요.";
        }
        if (!oHeader.postingDate) {
            return "전기일(BUDAT)을 입력하세요.";
        }
        if (!oHeader.docDate) {
            return "증빙일(BLDAT)을 입력하세요.";
        }
        if (!oHeader.currency) {
            return "통화(WAERS)를 입력하세요.";
        }

        // 개별항목 체크
        if (aItems.length === 0) {
            return "최소 1개 이상의 개별항목이 필요합니다.";
        }

        for (let i = 0; i < aItems.length; i++) {
            const item = aItems[i];
            if (!item.glAccount) {
                return `항목 ${item.itemNo}: 계정코드(HKONT)를 입력하세요.`;
            }
            if (!item.amount || parseFloat(item.amount) <= 0) {
                return `항목 ${item.itemNo}: 금액(WRBTR)을 입력하세요.`;
            }
        }

        // 차/대변 균형 체크
        let fDebit = 0;
        let fCredit = 0;
        aItems.forEach((item) => {
            const fAmount = parseFloat(item.amount) || 0;
            if (item.postingKey === "40") {
                fDebit += fAmount;
            } else {
                fCredit += fAmount;
            }
        });

        if (Math.abs(fDebit - fCredit) > 0.01) {
            return `차변(${fDebit})과 대변(${fCredit})이 일치하지 않습니다. 차액: ${(fDebit - fCredit).toFixed(2)}`;
        }

        return "";
    }

    /**
     * BAPI_ACC_DOCUMENT_POST 파라미터 구성
     */
    private _buildBapiParams(oHeader: IDocumentHeader, aItems: ILineItem[]): object {
        // DOCUMENTHEADER 구조
        const oDocumentHeader = {
            CompCode: oHeader.companyCode,
            DocDate: oHeader.docDate,
            PstngDate: oHeader.postingDate,
            DocType: oHeader.docType,
            RefDocNo: oHeader.refDocNo,
            HeaderTxt: oHeader.headerText,
            Username: "SAP_USER"
        };

        // ACCOUNTGL 테이블
        const aAccountGL = aItems.map((item, index) => ({
            ItemnoAcc: String((index + 1) * 10).padStart(10, "0"),
            GlAccount: item.glAccount.padStart(10, "0"),
            PstngKey: item.postingKey,
            CostCenter: item.costCenter,
            ProfitCtr: item.profitCenter,
            ItemText: item.itemText,
            TaxCode: item.taxCode
        }));

        // CURRENCYAMOUNT 테이블
        const aCurrencyAmount = aItems.map((item, index) => ({
            ItemnoAcc: String((index + 1) * 10).padStart(10, "0"),
            Currency: oHeader.currency,
            AmtDoccur: item.postingKey === "50" ? `-${item.amount}` : item.amount
        }));

        return {
            DocumentHeader: oDocumentHeader,
            AccountGL: aAccountGL,
            CurrencyAmount: aCurrencyAmount
        };
    }

    /**
     * 전표 전기 실행
     * 실제 환경에서는 OData 서비스 또는 RFC를 호출
     */
    private _executePost(oBapiParams: object): void {
        // 실제 구현 시:
        // const oModel = this.getView()!.getModel() as ODataModel;
        // oModel.callFunction("/PostDocument", { ... })

        console.log("BAPI_ACC_DOCUMENT_POST 호출 파라미터:", JSON.stringify(oBapiParams, null, 2));

        // 시뮬레이션: 전표번호 생성
        const sDocNo = String(Math.floor(Math.random() * 9000000000) + 1000000000);
        const oHeader: IDocumentHeader = (this.getView()!.getModel("header") as JSONModel).getData();

        MessageBox.success(
            `전표가 성공적으로 전기되었습니다.\n\n` +
            `전표번호: ${sDocNo}\n` +
            `회사코드: ${oHeader.companyCode}\n` +
            `회계연도: ${oHeader.postingDate.substring(0, 4)}\n\n` +
            `(시뮬레이션 - 실제 SAP 시스템 연결 시 BAPI_ACC_DOCUMENT_POST 호출)`,
            {
                title: "전기 완료"
            }
        );
    }
}
