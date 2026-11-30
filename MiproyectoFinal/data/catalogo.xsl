<?xml version="1.0" encoding="UTF-8"?>
<!--
  catalogo.xsl — Hoja XSLT 1.0 que transforma datos.xml en el HTML del catálogo.
  Se ejecuta desde js/catalog.js con XSLTProcessor (nativo del navegador o polyfill).

  Parámetros (los envía JavaScript con setParameter según los filtros del usuario):
    categoria      : 'todas' | 'hardware' | 'cloud' | 'redes' | 'dispositivos'
    disponibilidad : 'todas' | 'disponibles'  (disponibles = en-stock o pocas-unidades)
    busqueda       : texto en minúsculas a buscar en nombre, marca o descripción
    orden          : 'nombre' | 'precio-asc' | 'precio-desc' | 'calificacion'

  Salida: un fragmento HTML (<div>) que catalog.html inserta dentro de #catalogo.
-->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">

  <xsl:output method="html" encoding="UTF-8" indent="yes"/>

  <!-- ===== Parámetros con valores por defecto ===== -->
  <xsl:param name="categoria" select="'todas'"/>
  <xsl:param name="disponibilidad" select="'todas'"/>
  <xsl:param name="busqueda" select="''"/>
  <xsl:param name="orden" select="'nombre'"/>

  <!-- Alfabetos para pasar a minúsculas con translate() (XSLT 1.0 no tiene lower-case) -->
  <xsl:variable name="MAY" select="'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ'"/>
  <xsl:variable name="MIN" select="'abcdefghijklmnopqrstuvwxyzáéíóúüñ'"/>

  <!-- ===== Plantilla raíz ===== -->
  <xsl:template match="/catalogo">

    <!-- Selección de productos que cumplen TODOS los filtros -->
    <xsl:variable name="seleccion" select="producto[
        ($categoria = 'todas' or @categoria = $categoria)
        and ($disponibilidad = 'todas'
             or disponibilidad/@estado = 'en-stock'
             or disponibilidad/@estado = 'pocas-unidades')
        and ($busqueda = ''
             or contains(translate(concat(nombre, ' ', marca, ' ', descripcion), $MAY, $MIN), $busqueda))
      ]"/>

    <div class="catalog-output">
      <!-- Resumen del resultado (anunciado por lectores de pantalla vía aria-live en catalog.html) -->
      <p class="catalog-summary">
        Mostrando <strong><xsl:value-of select="count($seleccion)"/></strong>
        de <xsl:value-of select="count(producto)"/> productos
        · Actualizado: <time datetime="{@actualizado}"><xsl:value-of select="@actualizado"/></time>
      </p>

      <xsl:choose>
        <xsl:when test="count($seleccion) = 0">
          <p class="catalog-empty" role="status">
            No hay productos que coincidan con los filtros seleccionados.
          </p>
        </xsl:when>
        <xsl:otherwise>
          <ul class="catalog-grid" role="list">
            <!-- Ordenamiento según el parámetro $orden -->
            <xsl:choose>
              <xsl:when test="$orden = 'precio-asc'">
                <xsl:apply-templates select="$seleccion">
                  <xsl:sort select="precio" data-type="number" order="ascending"/>
                </xsl:apply-templates>
              </xsl:when>
              <xsl:when test="$orden = 'precio-desc'">
                <xsl:apply-templates select="$seleccion">
                  <xsl:sort select="precio" data-type="number" order="descending"/>
                </xsl:apply-templates>
              </xsl:when>
              <xsl:when test="$orden = 'calificacion'">
                <xsl:apply-templates select="$seleccion">
                  <xsl:sort select="calificacion" data-type="number" order="descending"/>
                </xsl:apply-templates>
              </xsl:when>
              <xsl:otherwise>
                <xsl:apply-templates select="$seleccion">
                  <xsl:sort select="nombre" data-type="text" order="ascending"/>
                </xsl:apply-templates>
              </xsl:otherwise>
            </xsl:choose>
          </ul>
        </xsl:otherwise>
      </xsl:choose>
    </div>
  </xsl:template>

  <!-- ===== Plantilla de cada producto: genera una tarjeta <article> ===== -->
  <xsl:template match="producto">
    <li class="catalog-item">
      <article class="product-card product-card--{@categoria}" aria-labelledby="titulo-{@id}">
        <header class="product-card__header">
          <span class="badge badge--{@categoria}">
            <xsl:call-template name="nombre-categoria">
              <xsl:with-param name="cat" select="@categoria"/>
            </xsl:call-template>
          </span>
          <xsl:if test="@destacado = 'si'">
            <span class="badge badge--destacado">★ Destacado</span>
          </xsl:if>
        </header>

        <h3 class="product-card__title" id="titulo-{@id}">
          <xsl:value-of select="nombre"/>
        </h3>
        <p class="product-card__brand">
          <xsl:value-of select="marca"/> · Ref. <xsl:value-of select="@id"/>
        </p>
        <p class="product-card__desc"><xsl:value-of select="descripcion"/></p>

        <!-- Especificaciones como lista de definición -->
        <dl class="specs">
          <xsl:for-each select="especificaciones/spec">
            <div class="specs__row">
              <dt><xsl:value-of select="@nombre"/></dt>
              <dd><xsl:value-of select="."/></dd>
            </div>
          </xsl:for-each>
        </dl>

        <footer class="product-card__footer">
          <p class="price">
            <span class="price__currency"><xsl:value-of select="precio/@moneda"/></span>
            <xsl:text> </xsl:text>
            <span class="price__value">
              <xsl:value-of select="format-number(precio, '#,##0.00')"/>
            </span>
            <xsl:if test="@categoria = 'cloud'">
              <span class="price__period">/mes</span>
            </xsl:if>
          </p>

          <p class="rating" aria-label="Calificación {calificacion} de 5">
            <span aria-hidden="true">★</span>
            <xsl:text> </xsl:text>
            <xsl:value-of select="calificacion"/>
          </p>

          <p class="stock stock--{disponibilidad/@estado}">
            <xsl:choose>
              <xsl:when test="disponibilidad/@estado = 'en-stock'">En stock</xsl:when>
              <xsl:when test="disponibilidad/@estado = 'pocas-unidades'">
                ¡Últimas <xsl:value-of select="disponibilidad/@unidades"/> unidades!
              </xsl:when>
              <xsl:when test="disponibilidad/@estado = 'bajo-pedido'">Bajo pedido</xsl:when>
              <xsl:otherwise>Agotado</xsl:otherwise>
            </xsl:choose>
          </p>

          <p class="warranty">
            <xsl:choose>
              <xsl:when test="garantia/@meses &gt; 0">
                Garantía: <xsl:value-of select="garantia/@meses"/> meses
              </xsl:when>
              <xsl:otherwise>Servicio con soporte 24/7</xsl:otherwise>
            </xsl:choose>
          </p>
        </footer>
      </article>
    </li>
  </xsl:template>

  <!-- ===== Plantilla con nombre: etiqueta legible de cada categoría ===== -->
  <xsl:template name="nombre-categoria">
    <xsl:param name="cat"/>
    <xsl:choose>
      <xsl:when test="$cat = 'hardware'">Hardware</xsl:when>
      <xsl:when test="$cat = 'cloud'">Cloud</xsl:when>
      <xsl:when test="$cat = 'redes'">Redes</xsl:when>
      <xsl:when test="$cat = 'dispositivos'">Dispositivos</xsl:when>
      <xsl:otherwise><xsl:value-of select="$cat"/></xsl:otherwise>
    </xsl:choose>
  </xsl:template>

</xsl:stylesheet>
