package com.didichuxing.doraemonkit.kit.webview

import android.annotation.SuppressLint
import android.webkit.WebView
import java.util.Collections

/**
 * ================================================
 * 作    者：jint（金台）
 * 版    本：1.0
 * 创建日期：2020/8/21-18:03
 * 描    述：
 * 修订历史：
 * ================================================
 */
object WebViewManager {
    public var url: String? = null

    private val javascriptInterfaces = LinkedHashMap<String, Any>()

    /**
     * Registers a custom JavaScript interface that will be injected into the
     * next H5 Door / common WebView opened by DoKit.
     */
    @JvmStatic
    fun addJavascriptInterface(name: String, javascriptInterface: Any) {
        if (name.isEmpty()) {
            throw IllegalArgumentException("JavaScript interface name must not be empty")
        }
        javascriptInterfaces[name] = javascriptInterface
    }

    @JvmStatic
    fun removeJavascriptInterface(name: String) {
        javascriptInterfaces.remove(name)
    }

    @JvmStatic
    fun clearJavascriptInterfaces() {
        javascriptInterfaces.clear()
    }

    @JvmStatic
    fun getJavascriptInterfaces(): Map<String, Any> {
        return Collections.unmodifiableMap(LinkedHashMap(javascriptInterfaces))
    }

    /**
     * Applies all registered custom interfaces to [webView]. Built-in DoKit
     * interfaces such as ``dokitJsi`` are injected separately by WebViewHook.
     */
    @JvmStatic
    @SuppressLint("JavascriptInterface")
    fun applyJavascriptInterfaces(webView: WebView) {
        for ((name, javascriptInterface) in javascriptInterfaces) {
            webView.addJavascriptInterface(javascriptInterface, name)
        }
    }
}
