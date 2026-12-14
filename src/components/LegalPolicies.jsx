
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./LegalPolicies.css";

const POLICY_DATA = {
    en: [
        {
            id: "privacy",
            label: "Privacy Policy",
            title: "Privacy Policy",
            intro:
                "This policy explains how BillBox collects, uses, stores and protects information when you use our jewellery billing application.",
            sections: [
                {
                    title: "1. Information We Collect",
                    paragraphs: [
                        "When you register or use BillBox, we may collect shop name, owner name, email address, mobile number, business address, GST details and shop logo.",
                        "Information entered while creating bills may include customer names, contact details, jewellery item details, prices, payments and outstanding balances.",
                        "We may also process account preferences, subscription details, application activity and technical information required to operate and secure the service."
                    ]
                },
                {
                    title: "2. How We Use Information",
                    paragraphs: [
                        "We use your information to provide billing services, maintain your account, display billing history, manage subscriptions and provide customer support.",
                        "Information may also be used to troubleshoot errors, improve application performance, prevent misuse and maintain service security."
                    ]
                },
                {
                    title: "3. Data Storage and Service Providers",
                    paragraphs: [
                        "BillBox uses third-party infrastructure providers, including Firebase services and Cloudflare services, for application functionality, authentication, database and file storage where applicable.",
                        "Your information may be processed or stored on infrastructure operated by these providers, subject to their respective terms and security practices."
                    ]
                },
                {
                    title: "4. Sharing of Information",
                    paragraphs: [
                        "We do not sell your personal or business information.",
                        "Information may be shared with infrastructure and service providers when required to operate BillBox, or when disclosure is required by applicable law or a lawful government request."
                    ]
                },
                {
                    title: "5. Data Security",
                    paragraphs: [
                        "We take reasonable technical and organisational measures to protect account and business information against unauthorised access, loss or misuse.",
                        "No online service can guarantee absolute security. You are responsible for keeping your login credentials confidential and securing access to your devices."
                    ]
                },
                {
                    title: "6. Data Retention and Deletion",
                    paragraphs: [
                        "Information is retained for as long as reasonably necessary to provide the service, maintain account records, resolve disputes and meet applicable legal requirements.",
                        "You may contact our support team to request information about your account or to request deletion. Certain records may need to be retained where required by law or for legitimate operational purposes."
                    ]
                },
                {
                    title: "7. Your Responsibility",
                    paragraphs: [
                        "You are responsible for ensuring that you have the necessary permission to enter and process customer information in BillBox. You should inform your customers where required by applicable privacy laws."
                    ]
                },
                {
                    title: "8. Policy Updates",
                    paragraphs: [
                        "We may update this policy from time to time. Updated terms will be published on this page with a revised effective date."
                    ]
                }
            ]
        },
        {
            id: "terms",
            label: "Terms & Conditions",
            title: "Terms & Conditions",
            intro:
                "By accessing or using BillBox, you agree to follow these terms and conditions. Please read them carefully before using the application.",
            sections: [
                {
                    title: "1. Use of the Service",
                    paragraphs: [
                        "BillBox provides digital jewellery billing and business management tools. You may use the application for your own authorised business operations.",
                        "You must not misuse the service, attempt unauthorised access, interfere with its operation or use it for any unlawful purpose."
                    ]
                },
                {
                    title: "2. Account Registration",
                    paragraphs: [
                        "You must provide accurate registration and business information and keep your account details updated.",
                        "You are responsible for activities performed through your account and for maintaining the confidentiality of your login credentials.",
                        "Account activation may be subject to verification and approval."
                    ]
                },
                {
                    title: "3. Billing Records and Accuracy",
                    paragraphs: [
                        "You are responsible for checking the accuracy of customer details, item descriptions, weights, rates, taxes, making charges, totals and payment records entered into the application.",
                        "BillBox is a billing tool. You remain responsible for the correctness, legality and compliance of your business transactions and invoices."
                    ]
                },
                {
                    title: "4. Subscription and Access",
                    paragraphs: [
                        "Access to paid features may depend on your selected subscription plan and its validity.",
                        "When a subscription expires, certain features, including creating new bills, may be restricted. Existing account records and other available features may remain accessible according to the service configuration."
                    ]
                },
                {
                    title: "5. Acceptable Use",
                    paragraphs: [
                        "You must not upload malicious files, attempt to access another shop's data, reverse engineer protected parts of the service or disrupt the application.",
                        "We may restrict or suspend access where there is suspected misuse, a security risk or a violation of these terms."
                    ]
                },
                {
                    title: "6. Service Availability",
                    paragraphs: [
                        "We aim to keep BillBox available and functioning reliably. However, temporary downtime may occur due to maintenance, technical issues, infrastructure failures or circumstances beyond our reasonable control.",
                        "Features may be updated, changed or discontinued as the product evolves."
                    ]
                },
                {
                    title: "7. Limitation of Responsibility",
                    paragraphs: [
                        "You should maintain your own appropriate business records and verify important billing and financial information.",
                        "To the extent permitted by applicable law, BillBox is not responsible for losses arising from incorrect information entered by users, compromised account credentials or interruptions caused by third-party services."
                    ]
                },
                {
                    title: "8. Changes to These Terms",
                    paragraphs: [
                        "We may revise these terms when required. Continued use of the service after updated terms are published constitutes acceptance of the revised terms, to the extent permitted by applicable law."
                    ]
                }
            ]
        },

        {
            id: "subscription",
            label: "Subscription & Payment",
            title: "Subscription & Payment Policy",
            intro:
                "This policy explains BillBox subscription plans, included features, free trial access, payments, renewals and subscription validity.",
            sections: [
                {
                    title: "1. Available Subscription Plans",
                    paragraphs: [
                        "BillBox currently offers the following subscription plans:"
                    ],
                    bullets: [
                        "1 Month Plan — ₹299: Unlimited bill creation, customer records, bill history, dashboard and reports.",
                        "3 Months Plan — ₹699: Includes the monthly plan features along with limited stock inventory access.",
                        "1 Year Plan — ₹2,499: Includes full inventory management and multiple shop branch access, along with the standard billing features.",
                        "Custom Plan — Pricing, duration and included features are determined by the BillBox administration team."
                    ]
                },
                {
                    title: "2. Free Trial",
                    paragraphs: [
                        "Eligible newly registered shops may receive a 3-day free trial from the date their trial is activated.",
                        "Trial availability and included features may depend on account verification and the configuration assigned to the account."
                    ]
                },
                {
                    title: "3. Subscription Activation",
                    paragraphs: [
                        "A paid subscription becomes active after the applicable payment and activation process is completed and confirmed.",
                        "For Custom Plans, the amount, duration and included features will be determined by the BillBox administration team.",
                        "Please retain your payment confirmation or transaction reference for future support requests."
                    ]
                },
                {
                    title: "4. Subscription Expiry and Feature Restrictions",
                    paragraphs: [
                        "Subscription validity is calculated according to the plan assigned to your account and its activation date.",
                        "After subscription expiry, creating new bills may be restricted until the subscription is renewed or a new eligible plan is activated.",
                        "Existing bills, customer records, bill history, dashboard and other available sections may remain accessible according to the application's current configuration."
                    ]
                },
                {
                    title: "5. Renewal and Plan Upgrade",
                    paragraphs: [
                        "You may renew your subscription or select another available plan by completing the applicable payment and activation process.",
                        "Plan upgrades, changes and Custom Plan assignments may be subject to administrative approval.",
                        "Please verify the selected plan, duration, included features and amount before making payment."
                    ]
                },
                {
                    title: "6. Payment Confirmation",
                    paragraphs: [
                        "If your payment is successful but your subscription is not activated or updated, contact support with your registered shop details and payment transaction reference.",
                        "Never share your password, OTP, UPI PIN or banking credentials with anyone claiming to provide support."
                    ]
                },
                {
                    title: "7. Pricing and Plan Changes",
                    paragraphs: [
                        "BillBox may revise subscription prices, available plans or included features in the future.",
                        "The applicable price and plan details will be displayed before a new purchase or renewal is completed.",
                        "Any Custom Plan pricing, duration and feature arrangements will be communicated or displayed before activation."
                    ]
                }
            ]
        },

        {
            id: "refund",
            label: "Refund & Support",
            title: "Refund & Support Policy",
            intro:
                "This policy describes how to contact BillBox support and how payment-related or service-related concerns are handled.",
            sections: [
                {
                    title: "1. Payment Issues",
                    paragraphs: [
                        "If an amount is deducted but the subscription is not activated, contact support with your registered email address, shop name and payment transaction reference.",
                        "We will review the available payment information and help resolve the issue."
                    ]
                },
                {
                    title: "2. Refund Requests",
                    paragraphs: [
                        "Refund requests are reviewed on a case-by-case basis, considering the payment status, subscription activation and applicable law.",
                        "Duplicate payments, confirmed technical payment errors or payments received without the corresponding service may be reviewed for correction or refund.",
                        "Nothing in this policy limits any refund or consumer rights that cannot legally be excluded under applicable law."
                    ]
                },
                {
                    title: "3. Incorrect Payments",
                    paragraphs: [
                        "Please verify the selected plan and payment amount before completing a transaction. If you believe you have made an incorrect or duplicate payment, contact support as soon as possible with the transaction details."
                    ]
                },
                {
                    title: "4. Technical Support",
                    paragraphs: [
                        "You may contact us for help with login issues, billing problems, subscription status, application errors and other BillBox-related concerns.",
                        "Please provide a clear description of the issue and relevant screenshots or transaction references where appropriate. Never send passwords or OTPs."
                    ]
                },
                {
                    title: "5. Support Contact",
                    paragraphs: [
                        "Email: billboxd.team@gmail.com",
                        "Phone: +91 93589 43693"
                    ]
                },
                {
                    title: "6. Resolution",
                    paragraphs: [
                        "We will make reasonable efforts to review support requests and provide an appropriate response. Resolution time may depend on the nature of the issue and any required third-party verification."
                    ]
                }
            ]
        }
    ],
    hi: [
        {
            id: "privacy",
            label: "प्राइवेसी पॉलिसी",
            title: "प्राइवेसी पॉलिसी",
            intro:
                "यह पॉलिसी बताती है कि BillBox एप्लिकेशन का उपयोग करते समय आपकी जानकारी कैसे एकत्र, उपयोग, सुरक्षित और स्टोर की जाती है।",
            sections: [
                {
                    title: "1. हम कौन-सी जानकारी लेते हैं",
                    paragraphs: [
                        "रजिस्ट्रेशन और उपयोग के दौरान हम दुकान का नाम, मालिक का नाम, ईमेल, मोबाइल नंबर, दुकान का पता, GST विवरण और दुकान का लोगो जैसी जानकारी ले सकते हैं।",
                        "बिल बनाते समय ग्राहक का नाम, संपर्क विवरण, आभूषण का विवरण, कीमत, भुगतान और बकाया राशि जैसी जानकारी दर्ज हो सकती है।",
                        "सेवा चलाने और सुरक्षित रखने के लिए अकाउंट प्राथमिकताएँ, सब्सक्रिप्शन विवरण और तकनीकी जानकारी भी प्रोसेस की जा सकती है।"
                    ]
                },
                {
                    title: "2. जानकारी का उपयोग",
                    paragraphs: [
                        "आपकी जानकारी का उपयोग बिलिंग सेवा देने, अकाउंट बनाए रखने, बिल हिस्ट्री दिखाने, सब्सक्रिप्शन मैनेज करने और सपोर्ट देने के लिए किया जाता है।",
                        "इसका उपयोग तकनीकी समस्याएँ ठीक करने, ऐप बेहतर बनाने, गलत उपयोग रोकने और सेवा की सुरक्षा बनाए रखने के लिए भी किया जा सकता है।"
                    ]
                },
                {
                    title: "3. डेटा स्टोरेज और थर्ड-पार्टी सेवाएँ",
                    paragraphs: [
                        "BillBox एप्लिकेशन के संचालन के लिए Firebase और Cloudflare जैसी थर्ड-पार्टी सेवाओं का उपयोग कर सकता है। इनका उपयोग आवश्यकता के अनुसार ऑथेंटिकेशन, डेटाबेस और फाइल स्टोरेज के लिए किया जाता है।",
                        "आपकी जानकारी इन सेवा प्रदाताओं के इंफ्रास्ट्रक्चर पर प्रोसेस या स्टोर हो सकती है।"
                    ]
                },
                {
                    title: "4. जानकारी साझा करना",
                    paragraphs: [
                        "हम आपकी व्यक्तिगत या व्यावसायिक जानकारी बेचते नहीं हैं।",
                        "सेवा चलाने के लिए आवश्यक इंफ्रास्ट्रक्चर प्रदाताओं के साथ जानकारी साझा की जा सकती है। कानून या वैध सरकारी अनुरोध की स्थिति में भी जानकारी देनी पड़ सकती है।"
                    ]
                },
                {
                    title: "5. डेटा की सुरक्षा",
                    paragraphs: [
                        "हम अकाउंट और व्यावसायिक जानकारी को अनधिकृत पहुँच, नुकसान और गलत उपयोग से बचाने के लिए उचित तकनीकी और संगठनात्मक उपाय अपनाते हैं।",
                        "कोई भी ऑनलाइन सेवा पूर्ण सुरक्षा की गारंटी नहीं दे सकती। अपने लॉगिन विवरण गोपनीय रखना और अपने डिवाइस को सुरक्षित रखना आपकी जिम्मेदारी है।"
                    ]
                },
                {
                    title: "6. डेटा रखना और हटाना",
                    paragraphs: [
                        "जानकारी को सेवा देने, अकाउंट रिकॉर्ड रखने, विवाद सुलझाने और कानूनी आवश्यकताओं के लिए उचित अवधि तक रखा जा सकता है।",
                        "अकाउंट की जानकारी या डेटा हटाने के अनुरोध के लिए सपोर्ट से संपर्क किया जा सकता है। कानून या वैध व्यावसायिक कारणों से कुछ रिकॉर्ड रखना आवश्यक हो सकता है।"
                    ]
                },
                {
                    title: "7. आपकी जिम्मेदारी",
                    paragraphs: [
                        "BillBox में ग्राहक की जानकारी दर्ज करने से पहले आवश्यक अनुमति लेना आपकी जिम्मेदारी है। लागू प्राइवेसी कानूनों के अनुसार ग्राहकों को जानकारी देना भी आपकी जिम्मेदारी हो सकती है।"
                    ]
                },
                {
                    title: "8. पॉलिसी में बदलाव",
                    paragraphs: [
                        "हम समय-समय पर इस पॉलिसी को अपडेट कर सकते हैं। अपडेट की गई पॉलिसी इस पेज पर नई प्रभावी तारीख के साथ प्रकाशित की जाएगी।"
                    ]
                }
            ]
        },
        {
            id: "terms",
            label: "नियम और शर्तें",
            title: "नियम और शर्तें",
            intro:
                "BillBox का उपयोग करके आप इन नियमों और शर्तों से सहमत होते हैं। कृपया एप्लिकेशन का उपयोग करने से पहले इन्हें ध्यान से पढ़ें।",
            sections: [
                {
                    title: "1. सेवा का उपयोग",
                    paragraphs: [
                        "BillBox डिजिटल ज्वेलरी बिलिंग और बिजनेस मैनेजमेंट टूल उपलब्ध कराता है। आप इसका उपयोग अपने अधिकृत व्यावसायिक कार्यों के लिए कर सकते हैं।",
                        "सेवा का गलत उपयोग, अनधिकृत पहुँच का प्रयास, ऐप के संचालन में बाधा या गैर-कानूनी गतिविधि की अनुमति नहीं है।"
                    ]
                },
                {
                    title: "2. अकाउंट रजिस्ट्रेशन",
                    paragraphs: [
                        "रजिस्ट्रेशन के समय सही जानकारी देना और उसे अपडेट रखना आपकी जिम्मेदारी है।",
                        "आपके अकाउंट से होने वाली गतिविधियों और लॉगिन विवरण की गोपनीयता की जिम्मेदारी आपकी होगी।",
                        "अकाउंट एक्टिवेशन सत्यापन और स्वीकृति पर निर्भर हो सकता है।"
                    ]
                },
                {
                    title: "3. बिल और रिकॉर्ड की शुद्धता",
                    paragraphs: [
                        "ग्राहक का विवरण, आभूषण, वजन, रेट, टैक्स, मेकिंग चार्ज, कुल राशि और भुगतान रिकॉर्ड की जाँच करना आपकी जिम्मेदारी है।",
                        "BillBox एक बिलिंग टूल है। अपने बिल, लेन-देन और कानूनी अनुपालन की शुद्धता की जिम्मेदारी आपकी ही रहेगी।"
                    ]
                },
                {
                    title: "4. सब्सक्रिप्शन और एक्सेस",
                    paragraphs: [
                        "पेड फीचर्स का उपयोग आपके चुने हुए प्लान और उसकी वैधता पर निर्भर हो सकता है।",
                        "सब्सक्रिप्शन समाप्त होने पर नए बिल बनाने जैसी कुछ सुविधाएँ बंद हो सकती हैं। अन्य उपलब्ध सेक्शन अकाउंट की मौजूदा सेटिंग के अनुसार खुले रह सकते हैं।"
                    ]
                },
                {
                    title: "5. स्वीकार्य उपयोग",
                    paragraphs: [
                        "आपको नुकसान पहुँचाने वाली फाइल अपलोड नहीं करनी चाहिए, किसी दूसरे शॉप के डेटा तक पहुँचने का प्रयास नहीं करना चाहिए और ऐप के संचालन में बाधा नहीं डालनी चाहिए।",
                        "गलत उपयोग, सुरक्षा जोखिम या नियमों के उल्लंघन की स्थिति में अकाउंट सीमित या सस्पेंड किया जा सकता है।"
                    ]
                },
                {
                    title: "6. सेवा की उपलब्धता",
                    paragraphs: [
                        "हम BillBox को उपलब्ध और सुचारू रखने का प्रयास करते हैं। मेंटेनेंस, तकनीकी समस्या, इंफ्रास्ट्रक्चर या हमारे नियंत्रण से बाहर की परिस्थितियों के कारण अस्थायी रुकावट हो सकती है।",
                        "प्रोडक्ट के विकास के साथ फीचर्स अपडेट, बदल या बंद किए जा सकते हैं।"
                    ]
                },
                {
                    title: "7. जिम्मेदारी की सीमा",
                    paragraphs: [
                        "आपको अपने जरूरी बिजनेस रिकॉर्ड सुरक्षित रखने और महत्वपूर्ण बिलिंग तथा वित्तीय जानकारी की जाँच करने की सलाह दी जाती है।",
                        "लागू कानून की अनुमति की सीमा तक, यूजर द्वारा गलत जानकारी दर्ज करने, अकाउंट की सुरक्षा में कमी या थर्ड-पार्टी सेवाओं की रुकावट से होने वाले नुकसान के लिए BillBox जिम्मेदार नहीं होगा।"
                    ]
                },
                {
                    title: "8. नियमों में बदलाव",
                    paragraphs: [
                        "आवश्यकता पड़ने पर इन नियमों को अपडेट किया जा सकता है। अपडेट प्रकाशित होने के बाद सेवा का उपयोग जारी रखना संशोधित नियमों की स्वीकृति माना जा सकता है, जहाँ कानून इसकी अनुमति देता है।"
                    ]
                }
            ]
        },

        {
            id: "subscription",
            label: "सब्सक्रिप्शन और पेमेंट",
            title: "सब्सक्रिप्शन और पेमेंट पॉलिसी",
            intro:
                "यह पॉलिसी BillBox के सब्सक्रिप्शन प्लान, उनमें मिलने वाली सुविधाओं, फ्री ट्रायल, भुगतान, रिन्यूअल और वैधता की जानकारी देती है।",
            sections: [
                {
                    title: "1. उपलब्ध सब्सक्रिप्शन प्लान",
                    paragraphs: [
                        "BillBox में वर्तमान में निम्नलिखित सब्सक्रिप्शन प्लान उपलब्ध हैं:"
                    ],
                    bullets: [
                        "1 महीने का प्लान — ₹299: अनलिमिटेड बिल, ग्राहक रिकॉर्ड, बिल हिस्ट्री, डैशबोर्ड और रिपोर्ट्स।",
                        "3 महीने का प्लान — ₹699: मासिक प्लान की सभी सुविधाओं के साथ सीमित स्टॉक इन्वेंटरी।",
                        "1 साल का प्लान — ₹2,499: सभी सामान्य बिलिंग सुविधाओं के साथ फुल इन्वेंटरी मैनेजमेंट और मल्टीपल शॉप ब्रांच एक्सेस।",
                        "कस्टम प्लान — इसकी कीमत, अवधि और मिलने वाली सुविधाएँ BillBox एडमिन टीम द्वारा निर्धारित की जाएँगी।"
                    ]
                },
                {
                    title: "2. फ्री ट्रायल",
                    paragraphs: [
                        "पात्र नए रजिस्टर्ड शॉप को ट्रायल एक्टिव होने की तारीख से 3 दिन का फ्री ट्रायल मिल सकता है।",
                        "ट्रायल की उपलब्धता और उसमें मिलने वाली सुविधाएँ अकाउंट वेरिफिकेशन और निर्धारित अकाउंट कॉन्फ़िगरेशन पर निर्भर कर सकती हैं।"
                    ]
                },
                {
                    title: "3. सब्सक्रिप्शन एक्टिवेशन",
                    paragraphs: [
                        "भुगतान और एक्टिवेशन प्रक्रिया पूरी होने तथा पुष्टि के बाद पेड सब्सक्रिप्शन एक्टिव होगा।",
                        "कस्टम प्लान की कीमत, अवधि और सुविधाएँ BillBox एडमिन टीम द्वारा निर्धारित की जाएँगी।",
                        "भविष्य में सहायता के लिए भुगतान की रसीद या ट्रांजैक्शन रेफरेंस सुरक्षित रखें।"
                    ]
                },
                {
                    title: "4. सब्सक्रिप्शन एक्सपायरी और फीचर प्रतिबंध",
                    paragraphs: [
                        "सब्सक्रिप्शन की वैधता आपके अकाउंट को दिए गए प्लान और उसकी एक्टिवेशन तारीख के अनुसार तय होगी।",
                        "सब्सक्रिप्शन समाप्त होने के बाद नया बिल बनाना प्रतिबंधित किया जा सकता है। यह प्रतिबंध सब्सक्रिप्शन रिन्यू या नया योग्य प्लान एक्टिव होने तक लागू रह सकता है।",
                        "पहले से बने बिल, ग्राहक रिकॉर्ड, बिल हिस्ट्री, डैशबोर्ड और अन्य उपलब्ध सेक्शन ऐप की मौजूदा सेटिंग के अनुसार उपलब्ध रह सकते हैं।"
                    ]
                },
                {
                    title: "5. रिन्यूअल और प्लान अपग्रेड",
                    paragraphs: [
                        "आप उपलब्ध प्लान चुनकर और संबंधित भुगतान तथा एक्टिवेशन प्रक्रिया पूरी करके अपना सब्सक्रिप्शन रिन्यू कर सकते हैं।",
                        "प्लान अपग्रेड, बदलाव और कस्टम प्लान का असाइनमेंट एडमिन की स्वीकृति पर निर्भर हो सकता है।",
                        "भुगतान करने से पहले प्लान, अवधि, सुविधाएँ और कीमत अवश्य जाँच लें।"
                    ]
                },
                {
                    title: "6. भुगतान की पुष्टि",
                    paragraphs: [
                        "यदि भुगतान सफल होने के बाद भी सब्सक्रिप्शन एक्टिव या अपडेट नहीं होता है, तो रजिस्टर्ड शॉप विवरण और पेमेंट ट्रांजैक्शन रेफरेंस के साथ सपोर्ट से संपर्क करें।",
                        "किसी भी सपोर्ट प्रतिनिधि के साथ पासवर्ड, OTP, UPI PIN या बैंकिंग जानकारी साझा न करें।"
                    ]
                },
                {
                    title: "7. कीमत और प्लान में बदलाव",
                    paragraphs: [
                        "BillBox भविष्य में सब्सक्रिप्शन की कीमत, उपलब्ध प्लान या उनमें मिलने वाली सुविधाओं में बदलाव कर सकता है।",
                        "नया प्लान खरीदने या रिन्यू करने से पहले लागू कीमत और प्लान की जानकारी दिखाई जाएगी।",
                        "कस्टम प्लान की कीमत, अवधि और सुविधाओं की जानकारी एक्टिवेशन से पहले दी जाएगी।"
                    ]
                }
            ]
        },

        {
            id: "refund",
            label: "रिफंड और सपोर्ट",
            title: "रिफंड और सपोर्ट पॉलिसी",
            intro:
                "यह पॉलिसी बताती है कि BillBox सपोर्ट से कैसे संपर्क करें और भुगतान या सेवा से जुड़ी समस्याओं को कैसे देखा जाता है।",
            sections: [
                {
                    title: "1. भुगतान से जुड़ी समस्या",
                    paragraphs: [
                        "यदि आपके अकाउंट से राशि कट गई है लेकिन सब्सक्रिप्शन एक्टिव नहीं हुआ, तो रजिस्टर्ड ईमेल, शॉप का नाम और पेमेंट ट्रांजैक्शन रेफरेंस के साथ सपोर्ट से संपर्क करें।",
                        "हम उपलब्ध भुगतान जानकारी की जाँच करके समस्या सुलझाने में सहायता करेंगे।"
                    ]
                },
                {
                    title: "2. रिफंड अनुरोध",
                    paragraphs: [
                        "रिफंड अनुरोध का मूल्यांकन भुगतान की स्थिति, सब्सक्रिप्शन एक्टिवेशन और लागू कानून को ध्यान में रखकर किया जाएगा।",
                        "डुप्लीकेट भुगतान, पुष्टि की गई तकनीकी भुगतान त्रुटि या सेवा के बिना प्राप्त भुगतान की जाँच सुधार या रिफंड के लिए की जा सकती है।",
                        "यह पॉलिसी लागू कानून के तहत मिलने वाले किसी भी अनिवार्य रिफंड या उपभोक्ता अधिकार को सीमित नहीं करती।"
                    ]
                },
                {
                    title: "3. गलत भुगतान",
                    paragraphs: [
                        "भुगतान पूरा करने से पहले प्लान और राशि जाँच लें। गलत या डुप्लीकेट भुगतान होने पर ट्रांजैक्शन विवरण के साथ जल्द से जल्द सपोर्ट से संपर्क करें।"
                    ]
                },
                {
                    title: "4. तकनीकी सहायता",
                    paragraphs: [
                        "लॉगिन, बिलिंग, सब्सक्रिप्शन स्टेटस, ऐप एरर और BillBox से जुड़ी अन्य समस्याओं के लिए सपोर्ट से संपर्क किया जा सकता है।",
                        "समस्या का स्पष्ट विवरण और जरूरत पड़ने पर स्क्रीनशॉट या ट्रांजैक्शन रेफरेंस दें। पासवर्ड या OTP कभी साझा न करें।"
                    ]
                },
                {
                    title: "5. सपोर्ट संपर्क",
                    paragraphs: [
                        "ईमेल: billboxd.team@gmail.com",
                        "फोन: +91 93589 43693"
                    ]
                },
                {
                    title: "6. समस्या का समाधान",
                    paragraphs: [
                        "हम सपोर्ट अनुरोधों की जाँच कर उचित जवाब देने का प्रयास करेंगे। समाधान का समय समस्या की प्रकृति और थर्ड-पार्टी पुष्टि की आवश्यकता पर निर्भर कर सकता है।"
                    ]
                }
            ]
        }
    ]
};

function LegalPolicies({ language, onBack }) {
    const navigate = useNavigate();
    const currentLanguage =
        language ||
        localStorage.getItem("billbox-language") ||
        document.documentElement.dataset.language ||
        "hi";

    const isHindi = currentLanguage === "hi";
    const policies = isHindi ? POLICY_DATA.hi : POLICY_DATA.en;

    const [activePolicy, setActivePolicy] = useState("privacy");

    const selectedPolicy =
        policies.find((policy) => policy.id === activePolicy) || policies[0];

    return (
        <main className="legal-page">
            <div className="legal-container">
                <div className="legal-topbar">
                    <button
                        type="button"
                        className="legal-back-button"
                        onClick={() => {
                            if (onBack) {
                                onBack();
                            } else {
                                navigate("/dashboard");
                            }
                        }}
                    >
                        <span aria-hidden="true">←</span>
                        {isHindi ? "डैशबोर्ड पर वापस जाएँ" : "Back to Dashboard"}
                    </button>
                </div>

                <div className="legal-layout">
                    <aside className="legal-sidebar">
                        <p className="legal-sidebar-label">
                            {isHindi ? "कानूनी जानकारी" : "LEGAL INFORMATION"}
                        </p>

                        <nav className="legal-nav" aria-label="Legal policies">
                            {policies.map((policy, index) => (
                                <button
                                    type="button"
                                    key={policy.id}
                                    className={`legal-nav-item ${activePolicy === policy.id ? "active" : ""
                                        }`}
                                    onClick={() => setActivePolicy(policy.id)}
                                >
                                    <span className="legal-nav-number">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <span>{policy.label}</span>
                                    <span className="legal-nav-arrow" aria-hidden="true">
                                        →
                                    </span>
                                </button>
                            ))}
                        </nav>
                    </aside>

                    <article className="legal-document">
                        <div className="legal-document-heading">
                            <p className="legal-eyebrow">
                                {isHindi ? "नीतियाँ और शर्तें" : "POLICIES & INFORMATION"}
                            </p>

                            <h1>{selectedPolicy.title}</h1>

                            <p className="legal-intro">{selectedPolicy.intro}</p>

                            <div className="legal-effective-date">
                                {isHindi
                                    ? "अंतिम अपडेट: 4 दिसंबर 2026"
                                    : "Last updated: 4 December 2026"}
                            </div>
                        </div>

                        <div className="legal-sections">
                            {selectedPolicy.sections.map((section, index) => (
                                <section className="legal-section" key={`${activePolicy}-${index}`}>
                                    <h2>{section.title}</h2>

                                    {section.paragraphs?.map((paragraph, paragraphIndex) => (
                                        <p key={paragraphIndex}>{paragraph}</p>
                                    ))}

                                    {section.bullets && (
                                        <ul>
                                            {section.bullets.map((item, itemIndex) => (
                                                <li key={itemIndex}>{item}</li>
                                            ))}
                                        </ul>
                                    )}
                                </section>
                            ))}
                        </div>

                        <div className="legal-contact">
                            <h2>
                                {isHindi ? "सहायता और संपर्क" : "Need Help?"}
                            </h2>

                            <p>
                                {isHindi
                                    ? "किसी भी कानूनी, भुगतान या अकाउंट संबंधी प्रश्न के लिए हमारी सपोर्ट टीम से संपर्क करें।"
                                    : "For legal, payment or account-related questions, contact our support team."}
                            </p>

                            <a href="mailto:billboxd.team@gmail.com">
                                billboxd.team@gmail.com
                            </a>

                            <span>+91 93589 43693</span>
                        </div>
                    </article>
                </div>
            </div>
        </main>
    );
}

export default LegalPolicies;
