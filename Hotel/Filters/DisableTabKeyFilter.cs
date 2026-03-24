using System;
using System.IO;
using System.Text;
using System.Web;
using System.Web.Mvc;

namespace Hotel.Filters
{
    public class DisableTabKeyFilter : ActionFilterAttribute
    {
        public override void OnResultExecuting(ResultExecutingContext filterContext)
        {
            var response = filterContext.HttpContext.Response;

            if (response.ContentType == "text/html" || string.IsNullOrEmpty(response.ContentType))
            {
                response.Filter = new TabBlockerResponseFilter(response.Filter, filterContext.HttpContext.Response);
            }
        }
    }

    public class TabBlockerResponseFilter : MemoryStream
    {
        private readonly Stream _responseStream;
        private readonly HttpResponseBase _response;

        public TabBlockerResponseFilter(Stream responseStream, HttpResponseBase response)
        {
            _responseStream = responseStream;
            _response = response;
        }

        public override void Write(byte[] buffer, int offset, int count)
        {
            string html = Encoding.UTF8.GetString(buffer, offset, count);

            if (_response.ContentType == "text/html" || html.Contains("<html"))
            {
                string script = "<script type=\"text/javascript\">" +
                    "(function() {" +
                    "  document.addEventListener('keydown', function(e) {" +
                    "    if (e.keyCode === 9 || e.key === 'Tab') {" +
                    "      e.preventDefault();" +
                    "      e.stopPropagation();" +
                    "    }" +
                    "  }, true);" +
                    "})();" +
                    "</script>";

                if (!html.Contains("DisableTabKeyFilter"))
                {
                    if (html.Contains("</body>"))
                    {
                        html = html.Replace("</body>", script + "</body>");
                    }
                    else
                    {
                        html += script;
                    }
                }
            }

            byte[] output = Encoding.UTF8.GetBytes(html);
            _responseStream.Write(output, 0, output.Length);
        }
    }
}